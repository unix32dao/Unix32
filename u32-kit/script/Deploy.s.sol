// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {Unix32} from "../src/Unix32.sol";

/// @notice Deploys Unix32 (U32) with the deploy-time allocation.
/// Required env: LP_HOLDER, COMMUNITY_POOL, ECO_TREASURY, OPS_TREASURY (addresses).
/// Optional env (WHOLE tokens, not wei): AMOUNT_LP, AMOUNT_COMMUNITY, AMOUNT_ECO, AMOUNT_OPS.
/// Defaults: 1,073,741,824 / 751,619,276 / 279,172,874 / 42,949,673 (= 50% / 35% / 13% / 2%, team 0%).
/// The signer is chosen on the command line (--account <keystore>, --ledger, --interactive or,
/// for a local anvil only, --unlocked --sender <addr>). No private key is read from env or files.
/// This script ONLY deploys the token and mints the allocation. It has NO PancakeSwap / router /
/// liquidity step: the 50% LP allocation simply goes to LP_HOLDER (testnet: the u32-lp test wallet).
/// Adding liquidity is a separate, optional script (script/AddLiquidity.s.sol, needs ADD_LIQUIDITY=true).
contract Deploy is Script {
    uint256 constant DEFAULT_LP = 1_073_741_824;
    uint256 constant DEFAULT_COMMUNITY = 751_619_276;
    uint256 constant DEFAULT_ECO = 279_172_874;
    uint256 constant DEFAULT_OPS = 42_949_673;

    function run() external returns (Unix32 token) {
        string[] memory labels = new string[](4);
        address[] memory recipients = new address[](4);
        uint256[] memory amounts = new uint256[](4);

        labels[0] = "LP";        recipients[0] = vm.envAddress("LP_HOLDER");      amounts[0] = vm.envOr("AMOUNT_LP", DEFAULT_LP);
        labels[1] = "COMMUNITY"; recipients[1] = vm.envAddress("COMMUNITY_POOL"); amounts[1] = vm.envOr("AMOUNT_COMMUNITY", DEFAULT_COMMUNITY);
        labels[2] = "ECOSYSTEM"; recipients[2] = vm.envAddress("ECO_TREASURY");   amounts[2] = vm.envOr("AMOUNT_ECO", DEFAULT_ECO);
        labels[3] = "OPS";       recipients[3] = vm.envAddress("OPS_TREASURY");   amounts[3] = vm.envOr("AMOUNT_OPS", DEFAULT_OPS);

        uint256 sum = amounts[0] + amounts[1] + amounts[2] + amounts[3];
        require(sum == 2_147_483_647, "allocation must sum to 2,147,483,647 whole tokens");
        require(block.chainid != 56, "Deploy.s.sol: mainnet (56) disabled in this kit - testnet only");
        // Testnet phase: only BSC testnet (97) or a local anvil (31337) are allowed.
        require(block.chainid == 97 || block.chainid == 31337, "Deploy.s.sol: only chainId 97 (BSC testnet) or 31337 (local anvil)");

        console2.log("chainId", block.chainid);
        for (uint256 i = 0; i < 4; i++) {
            console2.log(labels[i], recipients[i], amounts[i]);
        }

        vm.startBroadcast();
        token = new Unix32(labels, recipients, amounts);
        vm.stopBroadcast();

        console2.log("Unix32 (U32) deployed at", address(token));
        console2.log("totalSupply (wei)", token.totalSupply());
        for (uint256 i = 0; i < 4; i++) {
            require(token.balanceOf(recipients[i]) == amounts[i] * 1e18, "balance mismatch");
        }
    }
}
