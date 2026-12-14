"use server";

import { getDataSource } from "@/lib/data-source";
import type { DemoState } from "@/lib/types";

export async function obtenerSnapshotAction(): Promise<DemoState> {
  return getDataSource().getSnapshot();
}
