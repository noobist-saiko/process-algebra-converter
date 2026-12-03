# Known Limitations

The semantic validator and Member B's Common Semantic IR provider have not been
implemented yet.

Record unsupported constructs and incomplete semantic transformations here. The UI must surface applicable limitations to users instead of presenting approximations as equivalent conversions.

## Current converter limitations

- Only the provisional shared core syntax is converted. SD-, SMD-, and
  AD-specific extension nodes are reported as unsupported and stop conversion.
- Semantic completeness and reference resolution are not available until Member
  B provides the conversion input contract. The temporary syntax adapter marks
  those states as unknown; it does not infer them.
- Generated output is checked again with the current common parser. Target-
  specific parser profiles are not available yet.
- The shared-core rules preserve structure; they do not claim that diagram-
  specific behavior is equivalent.
