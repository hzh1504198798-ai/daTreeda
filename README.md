# 搭搭 Dada · AI 组件工作台

**Next.js 14 · React 18 · TypeScript**

用自然语言生成 React 组件，在 Sandpack 沙箱中预览，并通过事件总线连接组件。

| 功能 | 用途 |
| --- | --- |
| 组件生成 | 支持 OpenAI、Anthropic 和 DeepSeek，生成后经过 Babel 语法校验与沙箱适配 |
| 沙箱预览 | 在 Sandpack 中运行组件，通过消息桥访问事件、存储和数据接口 |
| 示例 | 用国家统计数据浏览示例了解组件的组织方式 |

## 本地运行

```bash
npm ci
npm run dev
```

打开 <http://localhost:3000>。使用 AI 生成时需要为所选模型提供访问凭据。

## 测试与构建

```bash
npm test
npm run build
```

[源代码](src/) · [测试](tests/) · [更新记录](CHANGELOG.md)
