---
title: Chelys hosts and recipes
---

# Chelys hosts and recipes

A Chelys host manages tools for one or more workspaces. The host starts a process, starts a container or connects to an existing endpoint. Core reads the resulting service description and opens a transport when a workspace requests the tool. The same recipe can serve multiple applications that implement its protocol.

## How two browsers share a host

Both browsers discover services in the account room. When one browser requests a service, Chelys opens a separate session for that peer. A language server and a typesetter can share the peer connection through different channels. Closing that connection leaves the other browser’s session and the shared project document intact.

[![Two browsers discover one Chelys host and exchange requests over separate WebRTC connections.](/img/architecture/chelys.png)](/img/architecture/chelys.png)

[Edit the connection diagram in draw.io](/img/architecture/chelys.drawio)

## Run the host

Clone [Core](https://github.com/lyrelabs-app/core) and [Chelys](https://github.com/lyrelabs-app/chelys) into adjacent directories. Use Node.js 24 and install the native build prerequisites listed in the [Chelys installation guide](https://github.com/lyrelabs-app/chelys#installation). Run the following commands from the Chelys directory for a headless host. For the desktop interface, use `npm run dev` after installing the dependencies.

```sh
npm ci
npm ci --prefix server
npm run build:server
npm run server
```

## Describe a runtime

Core disables remote development tasks by default. For a trusted deployment, set `developmentTasks.trustedChelysPreview` in the application’s `lyrelabs.app.ts` and rebuild. Keep `trustedBrowserPreview` set to the value you want for local scripts. The task settings are independent of document compilers and language servers.

An endpoint in [Chelys recipes](https://github.com/lyrelabs-app/chelys-recipes) declares its protocol and providers in `typeConfig`. A development toolchain matches both values before it offers the endpoint to a script. The example below shows part of a service description. The version strings identify the installed runtimes, while the recipe version identifies the installation instructions.

```json
{
  "protocol": "development-task/12",
  "providers": ["javascript", "typescript"],
  "runtimeVersions": { "javascript": "22", "typescript": "6.0.3" }
}
```

Only advertise versions that the installation supplies. Omit a version when the operator chooses the executable on the host. For a browser runtime, register each independently executable build under its own toolchain identifier and version. Its inspection function can read the runtime version from the installed assets. Keep the identifier stable because a saved task uses it to select the implementation.

A typesetter declares input extensions, output formats and compiler fields in its recipe. The workspace uses these fields to build the options menu. To test a new field, change its value and inspect the build log or output. Repeat with a second document to check that the two selections remain independent.

## Check a shared service

Run `npm run typecheck`, `npm run lint` and `npm run test:all` in Chelys. In the recipes checkout, run `npm run validate` and `npm test`. Pair one host, share a service with a second account and check that withdrawing the offer prevents new requests from that project. Repeat with the transport you intend to deploy.

The [Chelys benchmarks](reference/chelys-benchmarks.mdx) measure service requests, editor response and file transfers separately. Use the same document, network conditions and number of collaborators when comparing runs. Record the host configuration with the results so another contributor can repeat the measurement.
