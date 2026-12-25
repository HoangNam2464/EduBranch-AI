import { useTranslation } from "react-i18next";
import { PublicButton, cx } from "@/components/ds";
import { PATHS } from "@/routes/paths";
import { CardTitle, CheckList } from "@/pages/landing/landingShared";

interface RoleCopy {
  title: string;
  desc: string;
  points: string[];
  action: string;
}

export function RolesSection() {
  const { t } = useTranslation();
  const lecturer = t("g1.landing.roles.lecturer", { returnObjects: true }) as RoleCopy;
  const student = t("g1.landing.roles.student", { returnObjects: true }) as RoleCopy;
  return (
    <section className="w-full py-12 sm:py-16">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-8 lg:grid-cols-2 lg:gap-8 lg:px-12">
        <RoleCard
          copy={lecturer}
          className="bg-surface shadow-eb-card transition-shadow hover:shadow-eb-hover"
          iconClassName="text-primary"
          variant="primary"
          to={`${PATHS.AUTH.REGISTER}?role=lecturer`}
        />
        <RoleCard
          copy={student}
          className="bg-primary-subtle shadow-eb-card hover:shadow-eb-hover transition-shadow"
          iconClassName="text-accent"
          variant="primary"
          to={`${PATHS.AUTH.REGISTER}?role=student`}
        />
      </div>
    </section>
  );
}

function RoleCard({
  copy,
  className,
  iconClassName,
  variant,
  to,
}: {
  copy: RoleCopy;
  className: string;
  iconClassName: string;
  variant: "primary" | "secondary";
  to: string;
}) {
  return (
    <article className={cx("flex min-h-0 min-w-0 flex-1 flex-col gap-5 rounded-[24px] p-6 sm:rounded-[28px] sm:p-10 lg:p-12", className)}>
      <CardTitle>{copy.title}</CardTitle>
      <p className="text-[15px] leading-6 font-normal text-ink-secondary">{copy.desc}</p>
      <CheckList items={copy.points} iconClassName={iconClassName} className="pt-1" />
      <div className="mt-auto flex pt-3">
        <PublicButton variant={variant} to={to}>
          {copy.action}
        </PublicButton>
      </div>
    </article>
  );
}
