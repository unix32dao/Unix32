// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface IPancakeRouter02 {
    function factory() external view returns (address);
    function WETH() external view returns (address);
    function addLiquidityETH(address token, uint256 amountTokenDesired, uint256 amountTokenMin, uint256 amountETHMin, address to, uint256 deadline)
        external payable returns (uint256 amountToken, uint256 amountETH, uint256 liquidity);
}

/// @notice OPTIONAL and OFF by default. Adds U32/BNB liquidity on PancakeSwap V2 (BSC testnet).
/// Does nothing unless ADD_LIQUIDITY=true. Must be signed by the LP holder wallet.
/// Env: ADD_LIQUIDITY=true, U32_TOKEN, LP_TOKENS (whole tokens), LP_BNB_WEI, PANCAKE_V2_ROUTER (optional).
contract AddLiquidity is Script {
    address constant TESTNET_ROUTER = 0xD99D1c33F9fC3444f8101754aBC46c52416550D1;

    function run() external {
        if (!vm.envOr("ADD_LIQUIDITY", false)) {
            console2.log("ADD_LIQUIDITY is not true - skipping (PancakeSwap step is disabled by default).");
            return;
        }
        require(block.chainid != 56, "AddLiquidity: mainnet (56) disabled - testnet only");
        require(block.chainid == 97 || block.chainid == 31337, "AddLiquidity: only chainId 97 or 31337");
        address token = vm.envAddress("U32_TOKEN");
        uint256 amount = vm.envUint("LP_TOKENS") * 1e18;
        uint256 bnb = vm.envUint("LP_BNB_WEI");
        IPancakeRouter02 router = IPancakeRouter02(vm.envOr("PANCAKE_V2_ROUTER", TESTNET_ROUTER));
        vm.startBroadcast();
        IERC20(token).approve(address(router), amount); // exact amount, never unlimited
        (uint256 a, uint256 e, uint256 l) = router.addLiquidityETH{value: bnb}(token, amount, amount, bnb, msg.sender, block.timestamp + 1200);
        vm.stopBroadcast();
        console2.log("added U32 (wei)", a);
        console2.log("added BNB (wei)", e);
        console2.log("LP tokens", l);
    }
}
