// Home/away refer to the current shot, never to the owner of the room.
export function routeAudio(nearby, shooter, me) {
  return {
    fire: !nearby || shooter === me,
    impact: !nearby || shooter !== me,
    report: !nearby || shooter === me,
    victory: !nearby || shooter === me,
    receipt: !nearby || shooter !== me,
  };
}
