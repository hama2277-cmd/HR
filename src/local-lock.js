import lockfile from "proper-lockfile";
export async function lockLocal(folder) {
  try {
    return await lockfile.lock(folder, { stale: 30000 });
  } catch (e) {
    if (e.code === "ELOCKED")
      throw Error(
        "Stop the running workspace before opening or backing up this local database.",
      );
    throw e;
  }
}
