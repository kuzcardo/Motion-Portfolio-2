import { photoCredits } from "../data/projects";

/** Credit the photo licences ask for, over the top edge of the video. */
export default function PhotoCredit({ id }: { id: string }) {
  const text = photoCredits[id];
  return text ? <p className="photo-credit">{text}</p> : null;
}
