# Third-party notices

Production builds include `dist/licenses.md` with licenses from the JavaScript bundle. For the complete production dependency inventory, run `pnpm licenses list --prod`. Keep these notices and the project [LICENSE](LICENSE) when redistributing the source or production files.

## Styles and generated development worker

- Tailwind CSS includes an MIT license banner in the generated stylesheet. Copyright (c) Tailwind Labs, Inc.
- The checked-in MSW worker comes from the installed MSW package under the MIT license. Copyright (c) 2018–present Artem Zakharchenko.

## Vendored development guidance

`skills-lock.json` records the exact revision and provenance of each vendored guide. The MSW and Zod guides include their [MSW license](.agents/skills/msw/LICENSE) and [Zod license](.agents/skills/zod/LICENSE).

The remaining upstream guides carry the MIT license below. Preserve the applicable attribution when redistributing them.

| Guides                                 | Upstream license and attribution                                                                                                                                             |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feature-Sliced Design                  | Feature-Sliced Design skills project. [MIT declaration](https://github.com/feature-sliced/skills/blob/5e95aaebb84541742686e56352b7569acf4306f1/README.md#license).           |
| pnpm, Vite, Vitest                     | Copyright (c) 2025-PRESENT Anthony Fu <https://github.com/antfu>. [License](https://github.com/antfu/skills/blob/0ecc25a6dcc805074133f7315fb6965450c70990/LICENSE.md).       |
| Orval                                  | Copyright (c) 2025. [License](https://github.com/pproenca/dot-skills/blob/cf93c57cac89d6fc3e4194686000411567f5caf3/LICENSE).                                                 |
| Playwright Best Practices              | Copyright © 2026 Currents Software Inc. [License](https://github.com/currents-dev/playwright-best-practices-skill/blob/0b75b5835a87de1fdd202ba965f3bc5a27738fdf/LICENSE.md). |
| TanStack Form, Query, Router and Table | Copyright (c) 2026 tanstack-skills. [License](https://github.com/tanstack-skills/tanstack-skills/blob/6f5521ecbdfbfa3d54d335eba6c8b4df0b804c03/LICENSE).                     |

### MIT license

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
