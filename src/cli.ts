import {
  prepareDataset,
  validateDataset,
  validateCollection,
} from "./index.js";
const [cmd, id, version = "1.0.0", sourceDir] = process.argv
  .slice(2)
  .filter((x) => x !== "--non-commercial");
const options = {
  root: process.cwd(),
  version,
  caseId: process.env.HYDRA_CASE,
  sourceDir,
  nonCommercial: process.argv.includes("--non-commercial"),
  cacheDir: process.env.HYDRA_DATA_CACHE,
};
if (cmd === "validate" && !id) {
  for (const r of await validateCollection(options))
    console.log(
      r.id,
      r.version,
      r.count,
      r.manifestSha256,
      r.external ? "metadata" : "verified",
    );
} else {
  if (!id || !["prepare", "validate", "rebuild"].includes(cmd))
    throw Error("Expected validate, prepare or rebuild and a dataset ID");
  const data =
    cmd === "validate"
      ? await validateDataset(id, options)
      : await prepareDataset(id, { ...options, rebuild: cmd === "rebuild" });
  console.log(id, version, data.cases.length, data.manifestSha256);
}
