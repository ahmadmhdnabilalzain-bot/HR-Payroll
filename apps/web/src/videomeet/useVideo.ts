import { hireplusOn } from "../hireplus/mirror";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useToast } from "../ui/Toast";
import type { VideoOp } from "./state";

/** The video links for this screen: the feature's switch (on only while
 * HR or the General manager turned it on), and one step written to the
 * video log, with its undo in the toast. */
export function useVideo() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const on = state.hireOn.video && hireplusOn("video");
  const send = (op: VideoOp): void => dispatch({ type: "videomeet", op,
    by: me, role: state.role, on: data.hiring.asOf });
  const run = (op: VideoOp, say: string): void => {
    const seq = state.nextVideoEdit;
    send(op);
    toast.show(say, () => send({ kind: "undo", of: seq }));
  };
  const undo = (of: number, say: string): void => {
    send({ kind: "undo", of });
    toast.show(say);
  };
  return { on, data, state, role: state.role, send, run, undo };
}
