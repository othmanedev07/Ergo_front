// import node module libraries
import { Card, Container } from "react-bootstrap";

// import widget as custom components
import { PageHeading } from "widgets";

import { useAuthUser } from "hooks/useAuthUser";

const Settings = () => {
  const user = useAuthUser();

  const displayName =
    (user &&
      typeof user === "object" &&
      "nom_complet" in user &&
      typeof (user as { nom_complet?: unknown }).nom_complet === "string" &&
      (user as { nom_complet: string }).nom_complet) ||
    (user &&
      typeof user === "object" &&
      "name" in user &&
      typeof (user as { name?: unknown }).name === "string" &&
      (user as { name: string }).name) ||
    "Compte";

  const email =
    user &&
    typeof user === "object" &&
    "email" in user &&
    typeof (user as { email?: unknown }).email === "string"
      ? (user as { email: string }).email
      : null;

  return (
    <Container fluid className="p-6 ">
      <PageHeading heading="Compte" />
      <Card>
        <Card.Body>
          <div className="fw-semibold">{displayName}</div>
          {email && <div className="text-muted">{email}</div>}
        </Card.Body>
      </Card>
    </Container>
  );
};

export default Settings;
