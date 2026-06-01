// omnatalPpgProcessor.ts - DAY 3: FINGERTIP PPG SIGNAL PROCESSING

interface FrameBuffer {
  redChannel: number[];
  greenChannel: number[];
}

// Task 3.4: Lens coverage detection based on brightness threshold
export function isFingerOnLens(avgRed: number, avgGreen: number, avgBlue: number): boolean {
  const totalBrightness = (avgRed + avgGreen + avgBlue) / 3;
  // When a finger covers the lens with camera flash on, the red channel dominates heavily
  return avgRed > 180 && avgBlue < 60 && totalBrightness > 100;
}

// Task 3.6 & 3.7: Extract PPG trends to identify cardiovascular changes[cite: 1]
export function processPpgTelemetry(frameData: FrameBuffer) {
  const signalLength = frameData.greenChannel.length;
  if (signalLength < 100) return { status: "Weak Signal", message: "Press firmer and hold still." };[cite: 1]

  // Calculate simple peak-to-peak intervals as a crude HRV proxy
  let peaks = 0;
  for (let i = 1; i < signalLength - 1; i++) {
    if (frameData.greenChannel[i] > frameData.greenChannel[i - 1] && 
        frameData.greenChannel[i] > frameData.greenChannel[i + 1]) {
      peaks++;
    }
  }

  // Map findings to elevated or normal cardiovascular signal
  const isElevated = peaks > 40; // Simulated threshold for tachycardia/high stress
  return {
    status: isElevated ? "Elevated Signal" : "Normal Signal",
    message: isElevated ? "Elevated pulse trend detected." : "Cardiovascular signals appear stable."
  };
}