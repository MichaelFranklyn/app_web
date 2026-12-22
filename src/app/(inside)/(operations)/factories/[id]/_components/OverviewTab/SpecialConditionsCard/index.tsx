import { Card } from "@/components/Card";
import { Title } from "@/components/Title";

interface Props {
  note: string;
}

/** O que foi combinado com a fábrica e não cabe em campo nenhum. */
export function SpecialConditionsCard({ note }: Props) {
  return (
    <Card.Root>
      <Card.Header>
        <Card.Header.Title>Condições especiais</Card.Header.Title>
      </Card.Header>
      <Card.Body>
        <Title variant="body" className="whitespace-pre-line">
          {note}
        </Title>
      </Card.Body>
    </Card.Root>
  );
}
