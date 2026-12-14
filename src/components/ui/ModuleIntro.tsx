import "./ModuleIntro.css";

interface ModuleIntroProps {
  eyebrow: string;
  title: string;
  description: string;
}

export default function ModuleIntro({
  eyebrow,
  title,
  description,
}: ModuleIntroProps) {
  return (
    <div className="page-heading">
      <div className="page-eyebrow">{eyebrow}</div>
      <h1 className="page-title">{title}</h1>
      <p className="page-description">{description}</p>
    </div>
  );
}