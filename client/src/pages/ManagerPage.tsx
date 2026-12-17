import { useState } from "react";
import TeamRoster from "../features/manager/TeamRoster";
export default function ManagerPage({ current }: { current: string }) {
  const [month, set] = useState(current);
  return (
    <>
      <div className="spread">
        <div>
          <small>Manager workspace</small>
          <h1>Team reviews</h1>
        </div>
        <label>
          Review month{" "}
          <input
            type="month"
            required
            value={month}
            max={current}
            onChange={(e) => {
              if (e.target.validity.valid) set(e.target.value);
            }}
          />
        </label>
      </div>
      <TeamRoster key={month} month={month} />
    </>
  );
}
