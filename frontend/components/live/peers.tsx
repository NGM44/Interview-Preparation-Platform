import { getTopic } from "@/content/curriculum";
import { peers, samplePeers, type Peer } from "@/content/peers";
import { PeopleRow, PersonCard, primary } from "./people";

/** Other students to practise with. They are open to everyone, and cost no points. */
export function Peers({ canBook, onPick }: { canBook: (peer: Peer) => boolean; onPick: (peer: Peer) => void }) {
  return (
    <PeopleRow id="students" title="Live Mock Interview with other students" level="h2" who="students" sample={samplePeers}>
      {peers.map((peer) => (
        <PersonCard
          key={peer.id}
          name={peer.name}
          about={peer.background}
          facts={[["Preparing for", peer.goal], ["Practises", getTopic(peer.topic)!.name], ["Usually free", peer.free]]}
        >
          {!canBook(peer) && <p className="text-xs text-muted">Can’t be booked right now</p>}
          <button type="button" disabled={!canBook(peer)} onClick={() => onPick(peer)} aria-label={`Book a mock interview with ${peer.name}`} className={primary}>Book mock interview</button>
        </PersonCard>
      ))}
    </PeopleRow>
  );
}
