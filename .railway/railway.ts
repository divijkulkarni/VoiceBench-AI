import { defineRailway, project, service, volume } from "railway/iac";
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = "voicebench";
export default defineRailway(() => {
  const voicebench = service("voicebench", {
    volumeMounts: { "/data": volume("voicebench-volume", { region: "iad", sizeMB: 500 }) },
    build: { buildEnvironment: "V3", builder: "DOCKERFILE", dockerfilePath: "Dockerfile.railway" },
    healthcheck: "/health",
    healthcheckTimeout: 100,
    deploy: {
      numReplicas: 1,
      sleepApplication: true,
      restartPolicyType: "ON_FAILURE",
      restartPolicyMaxRetries: 2,
      limitOverride: { containers: { cpu: 1, memoryBytes: 536870912 } },
    },
  });

  return project("VoiceBench-V11", {
    variables: { managed: false },
    resources: [voicebench],
  });
});
