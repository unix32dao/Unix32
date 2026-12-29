# Unix32 (U32) 测试网套件

- 合约：src/Unix32.sol（固定 2,147,483,647 U32，无 owner/mint/burn/税，不可升级）
- 测试：forge test（19 项）
- 部署：见 DEPLOY_zh.md（仅 BSC 测试网 97；脚本禁止 chainId 56）
- 测试清单：TEST_zh.md
- 模拟：sim/local_anvil.sh、sim/fork_bsc_testnet.sh（输出在 sim/out/）
- 前端：frontend.patch、u32-site-src.zip、shots/
