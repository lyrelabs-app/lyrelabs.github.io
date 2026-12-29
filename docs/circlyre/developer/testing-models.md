# Check model interfaces and workspaces

## Verify FMI and MAT references

After running the import compatibility suite to populate the fixture cache, cross-check cached FMI and MAT files independently using Python with SciPy 1.17.0:

```sh
python scripts/docs/compatibility/verify_references.py
```

The verifier parses FMI model descriptions in declaration order to compare variable definitions and experiment metadata, and decodes MAT v4 and v5 workspaces through SciPy to verify array shapes and values without executing any vendor binaries.
