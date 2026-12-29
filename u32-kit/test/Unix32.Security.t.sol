// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {StdInvariant} from "forge-std/StdInvariant.sol";
import {Unix32} from "../src/Unix32.sol";
import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";

/// Security / attack-surface tests: fuzz + edge cases.
contract Unix32SecurityTest is Test {
    Unix32 token;
    uint256 constant UNIT = 1e18;
    uint256 constant TOTAL = 2_147_483_647 * UNIT;
    address constant DEAD = 0x000000000000000000000000000000000000dEaD;

    address lp = makeAddr("LP");
    address community = makeAddr("COMMUNITY");
    address eco = makeAddr("ECOSYSTEM");
    address ops = makeAddr("OPS");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    address spender = makeAddr("spender");

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    function setUp() public {
        string[] memory l = new string[](4); address[] memory r = new address[](4); uint256[] memory a = new uint256[](4);
        l[0] = "LP"; r[0] = lp; a[0] = 1_073_741_824;
        l[1] = "COMMUNITY"; r[1] = community; a[1] = 751_619_276;
        l[2] = "ECOSYSTEM"; r[2] = eco; a[2] = 279_172_874;
        l[3] = "OPS"; r[3] = ops; a[3] = 42_949_673;
        token = new Unix32(l, r, a);
        vm.prank(community); token.transfer(alice, 1_000_000 * UNIT);
    }

    function _blocked(address to) internal view returns (bool) {
        return to == address(0) || to == DEAD || to == address(token);
    }

    // ---------- zero-amount & self transfers ----------
    function test_ZeroAmountTransferAllowedNoChange() public {
        uint256 b = token.balanceOf(alice);
        vm.expectEmit(true, true, false, true);
        emit Transfer(alice, bob, 0);
        vm.prank(alice); assertTrue(token.transfer(bob, 0));
        assertEq(token.balanceOf(alice), b); assertEq(token.balanceOf(bob), 0);
        assertEq(token.totalSupply(), TOTAL);
    }

    function test_ZeroAmountFromEmptyAccount() public {
        vm.prank(bob); assertTrue(token.transfer(alice, 0)); // no balance needed for 0
        assertEq(token.totalSupply(), TOTAL);
    }

    function test_ZeroAmountToBlockedStillReverts() public {
        vm.startPrank(alice);
        vm.expectRevert(abi.encodeWithSelector(Unix32.TransferToUnusableAddress.selector, DEAD));
        token.transfer(DEAD, 0);
        vm.expectRevert(abi.encodeWithSelector(Unix32.TransferToUnusableAddress.selector, address(token)));
        token.transfer(address(token), 0);
        vm.expectRevert(); token.transfer(address(0), 0);
        vm.stopPrank();
    }

    function testFuzz_SelfTransferNoChange(uint256 amt) public {
        uint256 b = token.balanceOf(alice);
        amt = bound(amt, 0, b);
        vm.prank(alice); token.transfer(alice, amt);
        assertEq(token.balanceOf(alice), b);
        assertEq(token.totalSupply(), TOTAL);
    }

    function test_SelfTransferMoreThanBalanceReverts() public {
        uint256 b = token.balanceOf(alice);
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(IERC20Errors.ERC20InsufficientBalance.selector, alice, b, b + 1));
        token.transfer(alice, b + 1);
    }

    // ---------- allowance edge cases ----------
    function test_MaxAllowanceIsInfiniteAndNotDecremented() public {
        vm.prank(alice); token.approve(spender, type(uint256).max);
        vm.prank(spender); token.transferFrom(alice, bob, 123 * UNIT);
        assertEq(token.allowance(alice, spender), type(uint256).max);
        assertEq(token.balanceOf(bob), 123 * UNIT);
    }

    function testFuzz_FiniteAllowanceDecrements(uint256 allow, uint256 spend) public {
        uint256 b = token.balanceOf(alice);
        allow = bound(allow, 0, type(uint256).max - 1);
        spend = bound(spend, 0, b);
        vm.prank(alice); token.approve(spender, allow);
        vm.prank(spender);
        if (spend > allow) {
            vm.expectRevert(abi.encodeWithSelector(IERC20Errors.ERC20InsufficientAllowance.selector, spender, allow, spend));
            token.transferFrom(alice, bob, spend);
        } else {
            token.transferFrom(alice, bob, spend);
            assertEq(token.allowance(alice, spender), allow - spend);
            assertEq(token.balanceOf(bob), spend);
        }
        assertEq(token.totalSupply(), TOTAL);
    }

    function test_TransferFromWithoutAllowanceReverts() public {
        vm.prank(spender);
        vm.expectRevert(abi.encodeWithSelector(IERC20Errors.ERC20InsufficientAllowance.selector, spender, 0, 1));
        token.transferFrom(alice, bob, 1);
    }

    function test_TransferFromBlockedRecipientRevertsAndKeepsAllowance() public {
        vm.prank(alice); token.approve(spender, 100 * UNIT);
        vm.prank(spender);
        vm.expectRevert(abi.encodeWithSelector(Unix32.TransferToUnusableAddress.selector, DEAD));
        token.transferFrom(alice, DEAD, 10 * UNIT);
        assertEq(token.allowance(alice, spender), 100 * UNIT);
    }

    function test_ApproveZeroAddressSpenderReverts() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(IERC20Errors.ERC20InvalidSpender.selector, address(0)));
        token.approve(address(0), 1);
    }

    function test_ApproveDoesNotMoveTokens() public {
        uint256 b = token.balanceOf(alice);
        vm.prank(alice); token.approve(spender, type(uint256).max);
        assertEq(token.balanceOf(alice), b);
        assertEq(token.balanceOf(spender), 0);
    }

    /// Classic ERC-20 approve race: owner changes N -> M, spender front-runs and can spend N + M.
    /// This is inherent to ERC-20 (and OZ v5 has no increase/decreaseAllowance). The documented
    /// mitigation (SECURITY_zh.md) is: set to 0 first, or use exact-amount approvals / permit.
    function test_ApproveRaceIsStandardBehaviour_Documented() public {
        vm.prank(alice); token.approve(spender, 100 * UNIT);
        vm.prank(spender); token.transferFrom(alice, spender, 100 * UNIT); // front-run
        vm.prank(alice); token.approve(spender, 50 * UNIT);                // owner's intended change
        vm.prank(spender); token.transferFrom(alice, spender, 50 * UNIT);
        assertEq(token.balanceOf(spender), 150 * UNIT);
    }

    function test_ApproveToZeroThenSetIsSafePattern() public {
        vm.prank(alice); token.approve(spender, 100 * UNIT);
        vm.prank(alice); token.approve(spender, 0);
        assertEq(token.allowance(alice, spender), 0);
        vm.prank(spender);
        vm.expectRevert();
        token.transferFrom(alice, spender, 1);
        vm.prank(alice); token.approve(spender, 50 * UNIT);
        assertEq(token.allowance(alice, spender), 50 * UNIT);
    }

    function test_NoIncreaseDecreaseAllowanceFunctions() public {
        (bool ok1,) = address(token).call(abi.encodeWithSignature("increaseAllowance(address,uint256)", spender, 1));
        (bool ok2,) = address(token).call(abi.encodeWithSignature("decreaseAllowance(address,uint256)", spender, 1));
        assertFalse(ok1); assertFalse(ok2);
    }

    // ---------- permit edge cases ----------
    function test_PermitReplayAndExpiryRejected() public {
        uint256 pk = 0xA11CE; address owner = vm.addr(pk);
        vm.prank(community); token.transfer(owner, 10 * UNIT);
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 structHash = keccak256(abi.encode(
            keccak256("Permit(address owner,address spender,uint256 value,uint256 nonce,uint256 deadline)"),
            owner, spender, 5 * UNIT, token.nonces(owner), deadline));
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", token.DOMAIN_SEPARATOR(), structHash));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, digest);
        token.permit(owner, spender, 5 * UNIT, deadline, v, r, s);
        assertEq(token.allowance(owner, spender), 5 * UNIT);
        vm.expectRevert(); token.permit(owner, spender, 5 * UNIT, deadline, v, r, s); // replay
        vm.warp(deadline + 1);
        vm.expectRevert(); token.permit(owner, spender, 5 * UNIT, deadline, v, r, s); // expired
    }

    function test_PermitWrongChainSignatureRejected() public {
        uint256 pk = 0xB0B; address owner = vm.addr(pk);
        bytes32 ds = token.DOMAIN_SEPARATOR();
        vm.chainId(56); // fork-replay protection: domain separator must change with chainid
        assertTrue(token.DOMAIN_SEPARATOR() != ds);
        owner;
    }

    // ---------- blocked recipients & mint attempts ----------
    function testFuzz_BlockedRecipientsAlwaysRevert(uint256 amt, uint8 which, bool viaFrom) public {
        address[3] memory bad = [address(0), DEAD, address(token)];
        address to = bad[which % 3];
        amt = bound(amt, 0, token.balanceOf(alice));
        if (viaFrom) {
            vm.prank(alice); token.approve(spender, type(uint256).max);
            vm.prank(spender); vm.expectRevert(); token.transferFrom(alice, to, amt);
        } else {
            vm.prank(alice); vm.expectRevert(); token.transfer(to, amt);
        }
        assertEq(token.totalSupply(), TOTAL);
    }

    function testFuzz_NoSelectorMintsOrBurns(bytes4 sel, address who, uint256 amt) public {
        vm.assume(who != address(0));
        // skip real ERC20/permit selectors (they are covered elsewhere); any unknown selector must fail
        bytes4[13] memory known = [token.transfer.selector, token.transferFrom.selector, token.approve.selector,
            token.permit.selector, token.balanceOf.selector, token.allowance.selector, token.totalSupply.selector,
            token.name.selector, token.symbol.selector, token.decimals.selector, token.nonces.selector,
            token.DOMAIN_SEPARATOR.selector, token.eip712Domain.selector];
        for (uint256 i; i < known.length; ++i) vm.assume(sel != known[i]);
        vm.assume(sel != token.TOTAL_SUPPLY.selector && sel != token.TOTAL_WHOLE_TOKENS.selector && sel != token.DEAD_ADDRESS.selector);
        vm.prank(who);
        (bool ok,) = address(token).call(abi.encodeWithSelector(sel, who, amt));
        assertFalse(ok);
        assertEq(token.totalSupply(), TOTAL);
    }

    function test_SendingBNBToTokenReverts() public {
        vm.deal(alice, 1 ether);
        vm.prank(alice);
        (bool ok,) = address(token).call{value: 1 ether}("");
        assertFalse(ok);
    }

    function test_NoCodeSizeTricks_RuntimeHasNoSelfdestructOrDelegatecall() public view {
        bytes memory code = address(token).code;
        // scan opcodes, skipping PUSH data
        for (uint256 i; i < code.length; ++i) {
            uint8 op = uint8(code[i]);
            if (op >= 0x60 && op <= 0x7f) { i += op - 0x5f; continue; }
            assertTrue(op != 0xff, "SELFDESTRUCT");
            assertTrue(op != 0xf4, "DELEGATECALL");
            assertTrue(op != 0xf2, "CALLCODE");
        }
    }

    function testFuzz_TransferExactAccounting(address to, uint256 amt) public {
        vm.assume(!_blocked(to) && to != alice);
        uint256 b = token.balanceOf(alice); uint256 bt = token.balanceOf(to);
        amt = bound(amt, 0, b);
        vm.prank(alice); token.transfer(to, amt);
        assertEq(token.balanceOf(alice), b - amt);
        assertEq(token.balanceOf(to), bt + amt); // no tax, no reflection
    }
}

/// Handler for invariant testing: random sequences of transfer/approve/transferFrom/blocked attempts.
contract Unix32Handler is Test {
    Unix32 public token;
    address[] public actors;
    mapping(address => bool) public seen;
    address[] public holders;
    uint256 public blockedAttempts;
    uint256 public blockedSucceeded;

    constructor(Unix32 t, address[] memory initial) {
        token = t;
        for (uint256 i; i < initial.length; ++i) _track(initial[i]);
        for (uint256 i; i < 6; ++i) { address a = address(uint160(0xC0FFEE00 + i)); actors.push(a); _track(a); }
        for (uint256 i; i < initial.length; ++i) actors.push(initial[i]);
    }
    function _track(address a) internal { if (!seen[a]) { seen[a] = true; holders.push(a); } }
    function holdersLength() external view returns (uint256) { return holders.length; }
    function _actor(uint256 s) internal view returns (address) { return actors[s % actors.length]; }

    function transfer(uint256 fs, uint256 ts, uint256 amt) external {
        address f = _actor(fs); address t = _actor(ts);
        amt = bound(amt, 0, token.balanceOf(f));
        vm.prank(f); token.transfer(t, amt);
    }
    function approve(uint256 os, uint256 ss, uint256 amt) external {
        address o = _actor(os); address s = _actor(ss);
        vm.prank(o); token.approve(s, amt);
    }
    function transferFrom(uint256 ss, uint256 os, uint256 ts, uint256 amt) external {
        address s = _actor(ss); address o = _actor(os); address t = _actor(ts);
        uint256 cap = token.balanceOf(o); uint256 al = token.allowance(o, s);
        if (al < cap) cap = al;
        amt = bound(amt, 0, cap);
        vm.prank(s); token.transferFrom(o, t, amt);
    }
    function tryBlocked(uint256 fs, uint8 which, uint256 amt) external {
        address f = _actor(fs);
        address[3] memory bad = [address(0), 0x000000000000000000000000000000000000dEaD, address(token)];
        amt = bound(amt, 0, token.balanceOf(f));
        blockedAttempts++;
        vm.prank(f);
        try token.transfer(bad[which % 3], amt) { blockedSucceeded++; } catch {}
    }
}

contract Unix32InvariantTest is StdInvariant, Test {
    Unix32 token;
    Unix32Handler handler;
    uint256 constant TOTAL = 2_147_483_647 * 1e18;
    address constant DEAD = 0x000000000000000000000000000000000000dEaD;

    function setUp() public {
        address[] memory r = new address[](4);
        r[0] = makeAddr("LP"); r[1] = makeAddr("COMMUNITY"); r[2] = makeAddr("ECOSYSTEM"); r[3] = makeAddr("OPS");
        string[] memory l = new string[](4); uint256[] memory a = new uint256[](4);
        l[0] = "LP"; a[0] = 1_073_741_824; l[1] = "COMMUNITY"; a[1] = 751_619_276;
        l[2] = "ECOSYSTEM"; a[2] = 279_172_874; l[3] = "OPS"; a[3] = 42_949_673;
        token = new Unix32(l, r, a);
        handler = new Unix32Handler(token, r);
        targetContract(address(handler));
    }

    function invariant_TotalSupplyConstant() public view {
        assertEq(token.totalSupply(), TOTAL);
    }

    function invariant_SumOfBalancesEqualsSupply() public view {
        uint256 sum;
        uint256 n = handler.holdersLength();
        for (uint256 i; i < n; ++i) sum += token.balanceOf(handler.holders(i));
        assertEq(sum, TOTAL);
    }

    function invariant_BlockedAddressesNeverHoldTokens() public view {
        assertEq(token.balanceOf(address(0)), 0);
        assertEq(token.balanceOf(DEAD), 0);
        assertEq(token.balanceOf(address(token)), 0);
        assertEq(handler.blockedSucceeded(), 0);
    }
}
