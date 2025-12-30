import { useEffect, useRef, useState, type FormEvent } from "react";

export default function App() {
  const wss = useRef<WebSocket | null>(null);
  const webrtcConn = useRef<RTCPeerConnection | null>(null);

  const [offer, setOffer] = useState<RTCSessionDescriptionInit | "">("");
  const [answer, setAnswer] = useState<RTCSessionDescriptionInit | "">("");

  async function createOffer() {
    const offer = await webrtcConn.current?.createOffer();
    return offer;
  }

  async function createAnswer() {
    const answer = await webrtcConn.current?.createAnswer();
    return answer;
  }

  async function handleIceCandidate(event: RTCPeerConnectionIceEvent) {
    if (event.candidate) {
      // Send ICE candidate to the other peer via WebSocket
      wss.current?.send(JSON.stringify({ candidate: event.candidate }));
    }
  }

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:9999");
    const rtcConn = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });

    wss.current = ws;
    webrtcConn.current = rtcConn;

    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((stream) => {
        const myVideo = document.getElementById("myVideo") as HTMLVideoElement;
        myVideo.srcObject = stream;

        stream.getTracks().forEach((track) => {
          rtcConn.addTrack(track, stream);
        });
      });

    rtcConn.onicecandidate = handleIceCandidate;

    rtcConn.ontrack = (event) => {
      const remoteVideo = document.getElementById(
        "yourVideo"
      ) as HTMLVideoElement;
      remoteVideo.srcObject = event.streams[0];
    };

    ws.onmessage = async function (event) {
      const data = JSON.parse(event.data);

      // RECEIVING OFFER (callee)
      if (data.offer) {
        await webrtcConn.current!.setRemoteDescription(
          new RTCSessionDescription(data.offer)
        );

        const answer = (await createAnswer()) as RTCSessionDescriptionInit;
        await webrtcConn.current!.setLocalDescription(answer);

        setAnswer(answer);
        wss.current?.send(JSON.stringify({ answer }));
      }

      // RECEIVING ANSWER (caller)
      else if (data.answer) {
        await webrtcConn.current!.setRemoteDescription(
          new RTCSessionDescription(data.answer)
        );
      }

      // RECEIVING ICE CANDIDATE
      else if (data.candidate) {
        await webrtcConn.current!.addIceCandidate(
          new RTCIceCandidate(data.candidate)
        );
      }
    };

    return () => {
      if (wss.current?.OPEN) {
        wss.current.close();
      }
    };
  }, []);

  async function handleSendMessage(e: FormEvent) {
    e.preventDefault();

    const offer = (await createOffer()) as RTCSessionDescriptionInit;
    setOffer(offer);
    wss.current?.send(JSON.stringify({ offer }));
    webrtcConn.current?.setLocalDescription(offer);
  }

  return (
    <div>
      <h1 className="text-4xl font-black">
        One to one webrtc video/audio call
      </h1>

      <button onClick={handleSendMessage}>Init Webrtc connection</button>

      {/* <div>
        <h1>Offer:</h1>
        {JSON.stringify(offer)}
      </div>
      <div>
        <h1>Answer:</h1>
        {JSON.stringify(answer)}
      </div> */}

      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <h1>My video</h1>

          <video
            autoPlay
            id="myVideo"
            className="aspect-video w-full h-full object-cover max-w-xl"
          ></video>
        </div>
        <div className="grid gap-2">
          <h1>Your video</h1>

          <video
            autoPlay
            id="yourVideo"
            className="aspect-video w-full h-full object-cover max-w-xl"
          ></video>
        </div>
      </div>
    </div>
  );
}
