// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/**
 * @title  Unix32 / U32 (DRAFT - not audited, do not deploy without review)
 * @notice Fixed-supply, NON-BURNABLE ERC-20 for the Unix32 project on BNB Smart Chain.
 *
 *  INVARIANT (must hold forever):
 *      totalSupply() == TOTAL_SUPPLY == 2_147_483_647 * 10**18
 *  - The full supply is minted ONCE in the constructor; there is no mint function afterwards.
 *  - There is NO burn function: ERC20Burnable is not used and _burn is never called.
 *    The only way the base ERC-20 could reduce totalSupply is a transfer to address(0)
 *    (OZ ERC20._update subtracts from _totalSupply when to == address(0)). _update below
 *    rejects transfers to address(0), so totalSupply can never decrease.
 *  - Transfers to the conventional "dead" address 0x...dEaD and to the token contract itself
 *    are also rejected: they are not real burns in totalSupply, but the tokens would be
 *    permanently unusable ("soft burn" / stuck), which contradicts "not one token fewer".
 *
 *  Other properties:
 *   - No owner / admin role: no mint, no pause, no blacklist, no fees/taxes, no upgrade proxy,
 *     no withdraw function. Nobody can change balances or rules later.
 *   - ERC20Permit (EIP-2612) only adds gasless approvals; it has no burn path.
 *   - Initial distribution is fixed at deployment via recipients[]/amounts[] (sum must equal
 *     TOTAL_SUPPLY exactly).
 *
 *  User decisions (2026-12-17): name "Unix32", symbol "U32"; BNB Smart Chain (mainnet 56,
 *   testnet 97); NO transfer tax / fees; FIXED supply; ABSOLUTELY NO BURN.
 *
 *  Trade-off of blocking 0xdead / address(this): a few integrations or users that send tokens
 *  to 0xdead on purpose (e.g. "burn" dashboards) will get a revert instead. Tokens already sent
 *  to other contracts that cannot move them (e.g. a bridge or a lost-key wallet) cannot be
 *  prevented by the token contract; only the well-known dead addresses are blocked.
 */

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

contract Unix32 is ERC20, ERC20Permit {
    /// @notice Fixed total supply: 2^31 - 1 whole tokens (18 decimals).
    uint256 public constant TOTAL_SUPPLY = 2_147_483_647 * 10 ** 18;

    /// @notice Conventional burn address; transfers to it are rejected.
    address public constant DEAD_ADDRESS = 0x000000000000000000000000000000000000dEaD;

    error LengthMismatch();
    error NoRecipients();
    error ZeroAddressRecipient();
    error ZeroAmount();
    error AllocationSumMismatch(uint256 sum, uint256 expected);
    /// @dev Recipient would make tokens permanently unusable (address(0), 0xdead, or the token itself).
    error TransferToUnusableAddress(address to);

    /// @param recipients Allocation addresses (multisig, VestingWallets, ...).
    /// @param amounts    Token amounts in wei (18 decimals); must sum exactly to TOTAL_SUPPLY.
    constructor(address[] memory recipients, uint256[] memory amounts)
        ERC20("Unix32", "U32")
        ERC20Permit("Unix32")
    {
        uint256 n = recipients.length;
        if (n == 0) revert NoRecipients();
        if (n != amounts.length) revert LengthMismatch();

        uint256 sum = 0;
        for (uint256 i = 0; i < n; ++i) {
            address to = recipients[i];
            if (to == address(0)) revert ZeroAddressRecipient();
            // address(this) has no code yet during construction, but tokens sent there would be stuck.
            if (to == DEAD_ADDRESS || to == address(this)) revert TransferToUnusableAddress(to);
            if (amounts[i] == 0) revert ZeroAmount();
            sum += amounts[i];
            _mint(to, amounts[i]); // constructor mint: from == address(0), allowed
        }
        if (sum != TOTAL_SUPPLY) revert AllocationSumMismatch(sum, TOTAL_SUPPLY);
    }

    /// @dev Blocks transfers to address(0) (the only burn path in OZ ERC20), to 0xdead and to
    ///      the token contract itself. Minting (from == address(0)) is unaffected.
    function _update(address from, address to, uint256 value) internal override {
        if (to == address(0) || to == DEAD_ADDRESS || to == address(this)) {
            revert TransferToUnusableAddress(to);
        }
        super._update(from, to, value);
    }
}
