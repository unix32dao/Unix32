module.exports = {
  multipass: true, // 多轮优化，效果更好
  js2svg: {
    indent: 2,
    pretty: true, // 保持格式可读（可选）
  },
  plugins: [
    // ⚙️ 基础清理与优化
    'removeDoctype',
    'removeXMLProcInst',
    'removeComments',
    'removeMetadata',
    'removeTitle',
    'removeDesc',
    'removeUselessDefs',
    'cleanupAttrs',
    'mergePaths',
    'convertColors',
    'convertShapeToPath',
    'collapseGroups',
    'cleanupNumericValues',
    'convertTransform',
    'removeUselessStrokeAndFill',

    // 🚫 安全清理（删除潜在恶意或不必要元素）
    {
      name: 'removeScriptElements',
      type: 'perItem',
      fn: (item) => item.type === 'element' && item.name === 'script' ? false : undefined,
    },
    {
      name: 'removeStyleElements',
      type: 'perItem',
      fn: (item) => item.type === 'element' && item.name === 'style' ? false : undefined,
    },
    {
      name: 'removeForeignObjects',
      type: 'perItem',
      fn: (item) => item.type === 'element' && item.name === 'foreignObject' ? false : undefined,
    },
    {
      name: 'removeAttrs',
      params: {
        attrs: [
          // 移除所有事件属性（如 onclick、onload 等）
          'on.*',
          // 禁止命名空间和嵌入链接
          'xlink:href',
          'xmlns:xlink',
          'xml:base',
          'baseProfile',
          'style',
        ],
      },
    },
  ],
};
