import { View } from "react-native";
import type { HomeJob, JobId } from "../core/views";
import { space } from "../theme/tokens";
import { JobTile } from "./JobTile";

const chunk3 = <T,>(xs: readonly T[]): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += 3) out.push(xs.slice(i, i + 3));
  return out;
};

/** The everyday jobs in 3 equal columns (a short last row keeps widths). */
export function JobGrid(p: { jobs: readonly HomeJob[];
  onOpen: (job: JobId) => void }) {
  return (
    <View style={{ gap: space.s3 }}>
      {chunk3(p.jobs).map((row) => (
        <View key={row[0]?.id} style={{ flexDirection: "row",
          gap: space.s3 }}>
          {row.map((j) => (
            <JobTile key={j.id} job={j.id} badge={j.badge}
              onPress={() => p.onOpen(j.id)} />
          ))}
          {Array.from({ length: 3 - row.length }, (_, i) => (
            <View key={`pad-${i}`} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  );
}
