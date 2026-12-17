import { LogOut } from "lucide-react";
import { Avatar } from "./Avatar";
import Brand from "./Brand";
import type { Person } from "../types";
export default function AppHeader({
  actor,
  signOut,
}: {
  actor: Person;
  signOut: () => void;
}) {
  return (
    <header>
      <nav>
        <Brand />
        <div className="flex items-center gap-3">
          <Avatar name={actor.displayName} />
          <b className="hidden sm:block">{actor.displayName}</b>
          <button aria-label="Sign out" title="Sign out" onClick={signOut}>
            <LogOut />
          </button>
        </div>
      </nav>
    </header>
  );
}
