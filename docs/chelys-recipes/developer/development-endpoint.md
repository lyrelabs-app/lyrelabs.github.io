# Development endpoint

The development recipe (`chelys-recipes/recipes/codelyre/endpoint/lyrelabs-development/1.0.0/README.md`) implements `development-task/12`, bundling its runtime adapters, manifest, Dockerfile, and local test suite inside the versioned directory. Edit shared execution contracts in LyreLabs and run `npm run export:computation` there to refresh the exported endpoint modules.

## Execution and storage

Enable this endpoint only for trusted projects and users. The supervisor manages jobs and records the build state. It runs user tasks as UID 10001 and package provisioning separately as UID 10002. Provisioning accepts reviewed wheels only and keys every immutable environment by its content digest. Before launching a job, verify source revision, dependencies, and typed ports, hold the lease until terminal outputs commit, stream bytes and table rows through the shared artifact protocol, and release scratch files on completion.

## Debugging

The `python-debug` provider implements `development-debug/1` over the private service transport. Register additional language debuggers inside the provider map, advertise each provider independently, and connect them through `nativeDebugCapability` in LyreLabs so native and browser debug sessions share the same IDE controls.

## Verification

Run the [registry checks](chelys-registry.md#checking-against-chelys-and-lyrelabs) first, then run the development suites below with `PYTHON` pointing to an interpreter that has `debugpy` installed:

```sh
npm run test:development
npm run test:development:packages
npm run test:development:debug
```

On the target deployment host, also verify container UID permissions, job recovery after restart, and both WebSocket and WebRTC Chelys transports.
