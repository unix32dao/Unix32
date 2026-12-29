// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/**
 * @title  Unix32 (U32)
 * @notice Fixed-supply ERC-20 on BNB Smart Chain. DRAFT - not audited.
 *
 *  Rules (fixed forever, enforced by code):
 *   - Total supply = 2,147,483,647 U32 (2^31 - 1, the max signed 32-bit Unix time,
 *     2038-01-19 03:14:07 UTC), 18 decimals. Minted once in the constructor.
 *   - No owner, no admin, no mint, no burn, no tax/fee, no pause, no blacklist, not upgradeable.
 *   - Transfers to address(0), 0x...dEaD and this contract revert, so tokens can never be
 *     burned or made permanently unusable through those addresses.
 *
 *  INVARIANT: totalSupply() == TOTAL_SUPPLY at all times after construction.
 *
 *  Deploy-time allocation (all parameters, nothing hard-coded):
 *   - labels[i]      human-readable role, e.g. "LP", "COMMUNITY", "ECOSYSTEM", "OPS"
 *   - recipients[i]  receiving address (e.g. LP holder, community pool, Safe multisigs)
 *   - wholeTokens[i] amount in WHOLE tokens (NOT wei); the contract multiplies by 10**18.
 *   The sum of wholeTokens must equal exactly 2,147,483,647 or deployment reverts.
 *   Default split (see script/Deploy.s.sol): LP 50% 1,073,741,824 / COMMUNITY 35% 751,619,276 /
 *   ECOSYSTEM 13% 279,172,874 / OPS 2% 42,949,673 (team 0%).
 */

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

contract Unix32 is ERC20, ERC20Permit {
    /// @notice Total supply in whole tokens: 2^31 - 1.
    uint256 public constant TOTAL_WHOLE_TOKENS = 2_147_483_647;
    /// @notice Total supply in wei (18 decimals). Never changes.
    uint256 public constant TOTAL_SUPPLY = TOTAL_WHOLE_TOKENS * 10 ** 18;
    /// @notice Conventional burn address; transfers to it are rejected.
    address public constant DEAD_ADDRESS = 0x000000000000000000000000000000000000dEaD;

    /// @notice Emitted once per allocation at deployment.
    /// @param index  position in the allocation arrays
    /// @param label  role label, e.g. "LP", "COMMUNITY", "ECOSYSTEM", "OPS"
    /// @param to     recipient
    /// @param amount amount in wei (wholeTokens * 1e18)
    event Allocation(uint256 indexed index, string label, address indexed to, uint256 amount);

    error LengthMismatch();
    error NoRecipients();
    error ZeroAmount();
    error AllocationSumMismatch(uint256 sumWholeTokens, uint256 expectedWholeTokens);
    /// @dev Recipient would make tokens unusable: address(0), 0xdEaD, or this contract.
    error TransferToUnusableAddress(address to);

    constructor(string[] memory labels, address[] memory recipients, uint256[] memory wholeTokens)
        ERC20("Unix32", "U32")
        ERC20Permit("Unix32")
    {
        uint256 n = recipients.length;
        if (n == 0) revert NoRecipients();
        if (n != wholeTokens.length || n != labels.length) revert LengthMismatch();

        uint256 sum = 0;
        for (uint256 i = 0; i < n; ++i) {
            if (wholeTokens[i] == 0) revert ZeroAmount();
            sum += wholeTokens[i];
            uint256 amount = wholeTokens[i] * 10 ** 18;
            _mint(recipients[i], amount); // _update rejects 0x0 / 0xdEaD / this
            emit Allocation(i, labels[i], recipients[i], amount);
        }
        if (sum != TOTAL_WHOLE_TOKENS) revert AllocationSumMismatch(sum, TOTAL_WHOLE_TOKENS);
    }

    /// @dev Single choke point for mint and transfers. Rejecting to == address(0) removes the
    ///      only path in OZ ERC20 that lowers totalSupply (burn). Minting (from == 0) is only
    ///      reachable from the constructor because no other code calls _mint.
    function _update(address from, address to, uint256 value) internal override {
        if (to == address(0) || to == DEAD_ADDRESS || to == address(this)) {
            revert TransferToUnusableAddress(to);
        }
        super._update(from, to, value);
    }
}
