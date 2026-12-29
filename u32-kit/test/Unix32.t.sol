// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Unix32} from "../src/Unix32.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract Unix32Test is Test {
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

    function _defaults() internal view returns (string[] memory l, address[] memory r, uint256[] memory a) {
        l = new string[](4); r = new address[](4); a = new uint256[](4);
        l[0] = "LP";        r[0] = lp;        a[0] = 1_073_741_824;
        l[1] = "COMMUNITY"; r[1] = community; a[1] = 751_619_276;
        l[2] = "ECOSYSTEM"; r[2] = eco;       a[2] = 279_172_874;
        l[3] = "OPS";       r[3] = ops;       a[3] = 42_949_673;
    }

    function setUp() public {
        (string[] memory l, address[] memory r, uint256[] memory a) = _defaults();
        token = new Unix32(l, r, a);
    }

    // ---------- supply & metadata ----------
    function test_Metadata() public view {
        assertEq(token.name(), "Unix32");
        assertEq(token.symbol(), "U32");
        assertEq(token.decimals(), 18);
        assertEq(token.TOTAL_SUPPLY(), TOTAL);
        assertEq(token.TOTAL_WHOLE_TOKENS(), 2_147_483_647);
    }

    function test_SupplyAndAllocation() public view {
        assertEq(token.totalSupply(), TOTAL);
        assertEq(token.balanceOf(lp), 1_073_741_824 * UNIT);
        assertEq(token.balanceOf(community), 751_619_276 * UNIT);
        assertEq(token.balanceOf(eco), 279_172_874 * UNIT);
        assertEq(token.balanceOf(ops), 42_949_673 * UNIT);
        assertEq(token.balanceOf(lp) + token.balanceOf(community) + token.balanceOf(eco) + token.balanceOf(ops), TOTAL);
    }

    function test_AllocationEvents() public {
        (string[] memory l, address[] memory r, uint256[] memory a) = _defaults();
        vm.expectEmit(true, true, false, true);
        emit Unix32.Allocation(3, "OPS", ops, 42_949_673 * UNIT);
        new Unix32(l, r, a);
    }

    // ---------- no admin / mint / burn surface ----------
    function _callFails(bytes memory data) internal returns (bool) {
        (bool ok,) = address(token).call(data);
        return !ok;
    }

    function test_NoAdminMintBurnSelectors() public {
        assertTrue(_callFails(abi.encodeWithSignature("burn(uint256)", 1)));
        assertTrue(_callFails(abi.encodeWithSignature("burnFrom(address,uint256)", lp, 1)));
        assertTrue(_callFails(abi.encodeWithSignature("mint(address,uint256)", alice, 1)));
        assertTrue(_callFails(abi.encodeWithSignature("mint(uint256)", 1)));
        assertTrue(_callFails(abi.encodeWithSignature("owner()")));
        assertTrue(_callFails(abi.encodeWithSignature("transferOwnership(address)", alice)));
        assertTrue(_callFails(abi.encodeWithSignature("renounceOwnership()")));
        assertTrue(_callFails(abi.encodeWithSignature("pause()")));
        assertTrue(_callFails(abi.encodeWithSignature("upgradeToAndCall(address,bytes)", alice, "")));
        assertTrue(_callFails(abi.encodeWithSignature("setFee(uint256)", 1)));
        assertEq(token.totalSupply(), TOTAL);
    }

    // ---------- transfers ----------
    function test_TransferNoTax() public {
        vm.prank(lp);
        token.transfer(alice, 1_000 * UNIT);
        assertEq(token.balanceOf(alice), 1_000 * UNIT);
        vm.prank(alice);
        token.transfer(bob, 999 * UNIT);
        assertEq(token.balanceOf(bob), 999 * UNIT);
        assertEq(token.balanceOf(alice), 1 * UNIT);
        assertEq(token.totalSupply(), TOTAL);
    }

    function test_ApproveTransferFrom() public {
        vm.prank(lp);
        token.approve(alice, 500 * UNIT);
        assertEq(token.allowance(lp, alice), 500 * UNIT);
        vm.prank(alice);
        token.transferFrom(lp, bob, 300 * UNIT);
        assertEq(token.balanceOf(bob), 300 * UNIT);
        assertEq(token.allowance(lp, alice), 200 * UNIT);
        vm.prank(alice);
        vm.expectRevert();
        token.transferFrom(lp, bob, 201 * UNIT);
    }

    function test_InsufficientBalanceReverts() public {
        vm.prank(alice);
        vm.expectRevert();
        token.transfer(bob, 1);
    }

    function test_Permit() public {
        (address owner, uint256 pk) = makeAddrAndKey("permitOwner"); // throwaway test key (local only)
        vm.prank(lp);
        token.transfer(owner, 100 * UNIT);
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 typehash = keccak256("Permit(address owner,address spender,uint256 value,uint256 nonce,uint256 deadline)");
        bytes32 structHash = keccak256(abi.encode(typehash, owner, bob, 40 * UNIT, token.nonces(owner), deadline));
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", token.DOMAIN_SEPARATOR(), structHash));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, digest);
        token.permit(owner, bob, 40 * UNIT, deadline, v, r, s);
        assertEq(token.allowance(owner, bob), 40 * UNIT);
        assertEq(token.nonces(owner), 1);
        vm.prank(bob);
        token.transferFrom(owner, bob, 40 * UNIT);
        assertEq(token.balanceOf(bob), 40 * UNIT);
        // replay must fail
        vm.expectRevert();
        token.permit(owner, bob, 40 * UNIT, deadline, v, r, s);
    }

    // ---------- blocked destinations ----------
    function test_BlockedDestinations() public {
        vm.startPrank(lp);
        vm.expectRevert(abi.encodeWithSelector(Unix32.TransferToUnusableAddress.selector, DEAD));
        token.transfer(DEAD, 1);
        vm.expectRevert(abi.encodeWithSelector(Unix32.TransferToUnusableAddress.selector, address(token)));
        token.transfer(address(token), 1);
        vm.expectRevert(); // OZ ERC20InvalidReceiver(0) fires first
        token.transfer(address(0), 1);
        token.approve(alice, 10);
        vm.stopPrank();
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(Unix32.TransferToUnusableAddress.selector, DEAD));
        token.transferFrom(lp, DEAD, 1);
        assertEq(token.totalSupply(), TOTAL);
    }

    // ---------- bad allocations ----------
    function test_RevertSumTooLow() public {
        (string[] memory l, address[] memory r, uint256[] memory a) = _defaults();
        a[3] -= 1;
        vm.expectRevert(abi.encodeWithSelector(Unix32.AllocationSumMismatch.selector, 2_147_483_646, 2_147_483_647));
        new Unix32(l, r, a);
    }

    function test_RevertSumTooHigh() public {
        (string[] memory l, address[] memory r, uint256[] memory a) = _defaults();
        a[0] += 1;
        vm.expectRevert(abi.encodeWithSelector(Unix32.AllocationSumMismatch.selector, 2_147_483_648, 2_147_483_647));
        new Unix32(l, r, a);
    }

    function test_RevertLengthMismatch() public {
        (string[] memory l, address[] memory r,) = _defaults();
        uint256[] memory a = new uint256[](3);
        vm.expectRevert(Unix32.LengthMismatch.selector);
        new Unix32(l, r, a);
        string[] memory l2 = new string[](3);
        (, , uint256[] memory a4) = _defaults();
        vm.expectRevert(Unix32.LengthMismatch.selector);
        new Unix32(l2, r, a4);
    }

    function test_RevertEmpty() public {
        vm.expectRevert(Unix32.NoRecipients.selector);
        new Unix32(new string[](0), new address[](0), new uint256[](0));
    }

    function test_RevertZeroAmount() public {
        (string[] memory l, address[] memory r, uint256[] memory a) = _defaults();
        a[0] += a[3]; a[3] = 0;
        vm.expectRevert(Unix32.ZeroAmount.selector);
        new Unix32(l, r, a);
    }

    function test_RevertBadRecipients() public {
        (string[] memory l, address[] memory r, uint256[] memory a) = _defaults();
        r[3] = DEAD;
        vm.expectRevert(abi.encodeWithSelector(Unix32.TransferToUnusableAddress.selector, DEAD));
        new Unix32(l, r, a);
        r[3] = address(0);
        vm.expectRevert();
        new Unix32(l, r, a);
    }

    function test_SingleRecipientWholeSupply() public {
        string[] memory l = new string[](1); address[] memory r = new address[](1); uint256[] memory a = new uint256[](1);
        l[0] = "ALL"; r[0] = alice; a[0] = 2_147_483_647;
        Unix32 t = new Unix32(l, r, a);
        assertEq(t.balanceOf(alice), TOTAL);
        assertEq(t.totalSupply(), TOTAL);
    }

    // ---------- fuzz ----------
    function testFuzz_TransfersKeepSupply(address to, uint256 amount, address to2, uint256 amount2) public {
        vm.assume(to != address(0) && to != DEAD && to != address(token));
        vm.assume(to2 != address(0) && to2 != DEAD && to2 != address(token));
        amount = bound(amount, 0, token.balanceOf(community));
        vm.prank(community);
        token.transfer(to, amount);
        amount2 = bound(amount2, 0, token.balanceOf(to));
        vm.prank(to);
        token.transfer(to2, amount2);
        assertEq(token.totalSupply(), TOTAL);
        uint256 sumKnown = token.balanceOf(lp) + token.balanceOf(eco) + token.balanceOf(ops);
        assertLe(sumKnown, TOTAL);
    }

    function testFuzz_AnyBlockedTargetReverts(uint256 amount, uint8 which) public {
        amount = bound(amount, 1, token.balanceOf(lp));
        address[3] memory bad = [address(0), DEAD, address(token)];
        vm.prank(lp);
        vm.expectRevert();
        token.transfer(bad[which % 3], amount);
        assertEq(token.totalSupply(), TOTAL);
    }
}

/// Stateful invariant: random transfers/approvals never change totalSupply.
contract Handler is Test {
    Unix32 public token;
    address[] public actors;
    constructor(Unix32 t, address[] memory a) { token = t; actors = a; }
    function transfer(uint256 fromSeed, uint256 toSeed, uint256 amount) external {
        address from = actors[fromSeed % actors.length];
        address to = actors[toSeed % actors.length];
        amount = bound(amount, 0, token.balanceOf(from));
        vm.prank(from);
        token.transfer(to, amount);
    }
    function approveAndPull(uint256 fromSeed, uint256 spSeed, uint256 amount) external {
        address from = actors[fromSeed % actors.length];
        address sp = actors[spSeed % actors.length];
        amount = bound(amount, 0, token.balanceOf(from));
        vm.prank(from);
        token.approve(sp, amount);
        vm.prank(sp);
        token.transferFrom(from, sp, amount);
    }
}

contract Unix32InvariantTest is Test {
    Unix32 token;
    Handler handler;
    address[] actors;

    function setUp() public {
        for (uint256 i = 0; i < 6; i++) actors.push(address(uint160(0x1000 + i)));
        string[] memory l = new string[](4); address[] memory r = new address[](4); uint256[] memory a = new uint256[](4);
        l[0] = "LP"; l[1] = "COMMUNITY"; l[2] = "ECOSYSTEM"; l[3] = "OPS";
        r[0] = actors[0]; r[1] = actors[1]; r[2] = actors[2]; r[3] = actors[3];
        a[0] = 1_073_741_824; a[1] = 751_619_276; a[2] = 279_172_874; a[3] = 42_949_673;
        token = new Unix32(l, r, a);
        handler = new Handler(token, actors);
        targetContract(address(handler));
    }

    function invariant_TotalSupplyConstant() public view {
        assertEq(token.totalSupply(), 2_147_483_647 * 1e18);
        uint256 s;
        for (uint256 i = 0; i < actors.length; i++) s += token.balanceOf(actors[i]);
        assertEq(s, 2_147_483_647 * 1e18);
    }
}
