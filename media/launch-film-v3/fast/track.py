"""Track a screen quad through a clip (30 fps conformed) with feature flow + homography.
   python3 fast/track.py <clip.mp4> <out.json> x1,y1 x2,y2 x3,y3 x4,y4 [pad]     corners TL TR BR BL in clip pixels on frame 0"""
import sys, json, cv2, numpy as np
clip, out = sys.argv[1], sys.argv[2]
quad = np.array([[float(v) for v in p.split(",")] for p in sys.argv[3:7]], np.float32)
pad = float(sys.argv[7]) if len(sys.argv) > 7 else 18
cap = cv2.VideoCapture(clip); ok, f0 = cap.read(); g0 = cv2.cvtColor(f0, cv2.COLOR_BGR2GRAY)
def mask_for(q, shape):
    m = np.zeros(shape, np.uint8); c = q.mean(0); qq = c + (q - c) * (1 + pad / 100)
    cv2.fillConvexPoly(m, qq.astype(np.int32), 255); return m
quads = [quad.tolist()]; q = quad.copy(); prev = g0
while True:
    ok, f = cap.read()
    if not ok: break
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
    p0 = cv2.goodFeaturesToTrack(prev, 400, 0.004, 4, mask=mask_for(q, prev.shape))
    H = None
    if p0 is not None and len(p0) >= 8:
        p1, st, _ = cv2.calcOpticalFlowPyrLK(prev, g, p0, None, winSize=(31, 31), maxLevel=3)
        a, b = p0[st.ravel() == 1], p1[st.ravel() == 1]
        if len(a) >= 8: H, _ = cv2.findHomography(a, b, cv2.RANSAC, 1.5)
    if H is not None: q = cv2.perspectiveTransform(q.reshape(-1, 1, 2), H).reshape(-1, 2)
    quads.append(q.tolist()); prev = g
# smooth the path a little (5-frame triangular) to remove jitter
Q = np.array(quads); k = np.array([1, 2, 3, 2, 1], float); k /= k.sum()
P = np.pad(Q, ((2, 2), (0, 0), (0, 0)), mode="edge"); S = sum(k[i] * P[i:i + len(Q)] for i in range(5))
json.dump(dict(w=f0.shape[1], h=f0.shape[0], quads=np.round(S, 2).tolist()), open(out, "w"))
print(out, len(quads), "frames; drift of TL:", np.round(S[-1][0] - S[0][0], 1))
