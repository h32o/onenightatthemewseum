import { decodeSignal, encodeSignal } from "./code";

const ICE_TIMEOUT = 3000;

const CONFIG: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export interface Link {
  send(message: unknown): void;
  close(): void;
  readonly open: boolean;
}

export interface LinkHandlers {
  onMessage(message: unknown): void;
  onOpen(): void;
  onClose(): void;
}

export interface HostLink {
  code: string;
  accept(answerCode: string): Promise<Link>;
  close(): void;
}

export interface GuestLink {
  code: string;
  link: Promise<Link>;
  close(): void;
}

export async function createHostLink(handlers: LinkHandlers): Promise<HostLink> {
  const peer = new RTCPeerConnection(CONFIG);
  const channel = peer.createDataChannel("game", { ordered: true });

  await peer.setLocalDescription(await peer.createOffer());
  await gatherIce(peer);
  const code = await encodeSignal(peer.localDescription!.sdp);

  const opened = new Promise<Link>((resolve, reject) => {
    channel.onopen = () => {
      handlers.onOpen();
      resolve(makeLink(peer, channel));
    };
    channel.onmessage = (event) => handlers.onMessage(JSON.parse(event.data));
    channel.onclose = () => handlers.onClose();
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === "failed") {
        reject(new Error("Connexion impossible"));
      }
    };
  });

  return {
    code,
    async accept(answerCode: string): Promise<Link> {
      const answer = await decodeSignal(answerCode);
      await peer.setRemoteDescription({ type: "answer", sdp: answer });
      return opened;
    },
    close: () => peer.close(),
  };
}

export async function createGuestLink(
  hostCode: string,
  handlers: LinkHandlers,
): Promise<GuestLink> {
  const peer = new RTCPeerConnection(CONFIG);

  peer.onconnectionstatechange = () => {
    if (peer.connectionState === "failed") {
      handlers.onClose();
    }
  };

  const channel = new Promise<RTCDataChannel>((resolve) => {
    peer.ondatachannel = (event) => resolve(event.channel);
  });

  await peer.setRemoteDescription({
    type: "offer",
    sdp: await decodeSignal(hostCode),
  });
  await peer.setLocalDescription(await peer.createAnswer());
  await gatherIce(peer);
  const code = await encodeSignal(peer.localDescription!.sdp);

  const link = channel.then(
    (dataChannel) =>
      new Promise<Link>((resolve) => {
        dataChannel.onmessage = (event) => handlers.onMessage(JSON.parse(event.data));
        dataChannel.onclose = () => handlers.onClose();
        dataChannel.onopen = () => {
          handlers.onOpen();
          resolve(makeLink(peer, dataChannel));
        };
      }),
  );

  return { code, link, close: () => peer.close() };
}

function makeLink(peer: RTCPeerConnection, channel: RTCDataChannel): Link {
  return {
    send: (message) => {
      if (channel.readyState === "open") {
        channel.send(JSON.stringify(message));
      }
    },
    close: () => {
      channel.close();
      peer.close();
    },
    get open() {
      return channel.readyState === "open";
    },
  };
}

function gatherIce(peer: RTCPeerConnection): Promise<void> {
  if (peer.iceGatheringState === "complete") {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const done = () => {
      peer.removeEventListener("icegatheringstatechange", check);
      clearTimeout(timer);
      resolve();
    };
    const check = () => {
      if (peer.iceGatheringState === "complete") {
        done();
      }
    };

    const timer = setTimeout(done, ICE_TIMEOUT);
    peer.addEventListener("icegatheringstatechange", check);
  });
}
