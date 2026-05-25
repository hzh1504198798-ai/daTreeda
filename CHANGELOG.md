# Changelog

## [0.1.0.1] - 2026-05-25

### Fixed
- Fix button-in-button hydration error: SheetTrigger now uses render prop instead of wrapping Button component
- Fix Button component missing forwardRef, causing DialogClose ref attachment failure

## [0.1.0.0] - 2026-05-25

### Added
- AI Component Aggregation Platform (搭搭Dada) initial release
- Natural language to React component code generation via LLM (OpenAI, Anthropic, DeepSeek)
- Sandpack sandbox with postMessage bridge for bus, storage, and data APIs
- Publish/subscribe event bus with wildcard support for component communication
- Drag-and-drop dashboard grid via react-grid-layout
- IndexedDB persistence layer via Dexie.js
- Codegen Pipeline: prompt assembly → LLM → code extraction → Babel validation → sandbox adaptation
- NBS statistics data proxy with catalog, indicators, search, and query endpoints
- Demo component: NBS Statistics Explorer
- Settings panel with multi-model selection, API key management, and dark/light theme toggle
- shadcn/ui component library with Sheet, Dialog, Button, Input, ScrollArea, Card
