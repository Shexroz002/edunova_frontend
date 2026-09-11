import { useCallback, useEffect, useRef, useState } from 'react';

type RecorderKind = 'voice' | 'video_message';

export function useMediaRecorder() {
  const [kind, setKind] = useState<RecorderKind | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [recordedFile, setRecordedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  const reset = useCallback(() => {
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder?.state === 'recording') recorder.stop();
    releaseStream();
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setKind(null);
    setIsRecording(false);
    setDuration(0);
    setPreviewUrl(null);
    setRecordedFile(null);
    setError(null);
    chunksRef.current = [];
  }, [releaseStream]);

  const start = useCallback(async (nextKind: RecorderKind) => {
    reset();
    try {
      const stream = await navigator.mediaDevices.getUserMedia(
        nextKind === 'voice'
          ? { audio: true }
          : { audio: true, video: { facingMode: 'user', width: 720, height: 720 } },
      );
      const preferredMime =
        nextKind === 'voice'
          ? ['audio/webm;codecs=opus', 'audio/webm']
          : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
      const mimeType = preferredMime.find((value) => MediaRecorder.isTypeSupported(value));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];
      setKind(nextKind);
      setDuration(0);
      setError(null);

      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        if (recorderRef.current !== recorder) return;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        const extension = nextKind === 'voice' ? 'webm' : 'webm';
        const file = new File([blob], `${nextKind}-${Date.now()}.${extension}`, { type: recorder.mimeType });
        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        setRecordedFile(file);
        setPreviewUrl(url);
        setIsRecording(false);
        releaseStream();
      };

      recorder.start(250);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => setDuration((value) => value + 1), 1000);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Media qurilmasiga ruxsat berilmadi');
      releaseStream();
    }
  }, [releaseStream, reset]);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }, []);

  useEffect(
    () => () => {
      releaseStream();
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    [releaseStream],
  );

  return {
    kind,
    isRecording,
    duration,
    previewUrl,
    recordedFile,
    error,
    stream: streamRef.current,
    start,
    stop,
    reset,
  };
}
