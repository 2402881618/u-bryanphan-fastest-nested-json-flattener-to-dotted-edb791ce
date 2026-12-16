# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=makefun)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/2402881618/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=makefun)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/2402881618/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=makefun)

Flattens a JSON array of nested objects into dotted-column CSV as fast as
possible in Node 22: one `JSON.parse`, one recursive walk per row with
column names interned in a null-prototype object, cells stored as flat
index/text pairs, and rows rendered by dense scatter or by comma-gap runs
depending on how sparse the table is.

Run it with:

```sh
node main.ts
```

It reads the only file in `MAKEFUN_INPUT_DIR` (fallback `/input`) and
writes the same basename with a `.out` extension into
`MAKEFUN_OUTPUT_DIR` (fallback `/output`).
