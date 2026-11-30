import { View } from "react-native";
import type { HomeJob, JobId } from "../core/views";
import { space } from "../theme/tokens";
import { JobTile } from "./JobTile";

const chunk2 = <T,>(xs: readonly T[]): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += 2) out.push(xs.slice(i, i + 2));
  return out;
};

/** The jobs in 2 columns (the phone everyday-jobs grid). */
export function JobGrid(p: { jobs: readonly HomeJob[];
  onOpen: (job: JobId) => void }) {
  return (
    <View style={{ gap: space.s3 }}>
      {chunk2(p.jobs).map((pair) => (
        <View key={pair[0]?.id} style={{ flexDirection: "row",
          gap: space.s3 }}>
          {pair.map((j) => (
            <JobTile key={j.id} job={j.id} badge={j.badge}
              onPress={() => p.onOpen(j.id)} />
          ))}
          {pair.length === 1 ? <View style={{ flex: 1 }} /> : null}
        </View>
      ))}
    </View>
  );
}
