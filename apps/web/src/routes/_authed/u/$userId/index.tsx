import { createFileRoute } from "@tanstack/react-router";
import { PublicProfile } from "../../../../features/profile/profile-view";

export const Route = createFileRoute("/_authed/u/$userId/")({
  component: RouteComponent,
});

function RouteComponent() {
  const { userId } = Route.useParams();
  return <PublicProfile userId={userId} />;
}
