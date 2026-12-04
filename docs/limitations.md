# Known Limitations

Member B's semantic validator and Common Semantic IR provider are implemented.

Record unsupported constructs and incomplete semantic transformations here. The UI must surface applicable limitations to users instead of presenting approximations as equivalent conversions.

## Current converter limitations

- Only the provisional shared core syntax is converted. SD-, SMD-, and
  AD-specific extension nodes are reported as unsupported and stop conversion.
- Semantic completeness and reference resolution are connected through Member
  B's `provideConversionDocument`. The syntax-only adapter remains available for
  isolated converter use and marks those states as unknown; the application
  workflow does not use it by default.
- Generated output is checked again with the current common parser. Target-
  specific parser profiles are not available yet.
- The shared-core rules preserve structure; they do not claim that diagram-
  specific behavior is equivalent.
