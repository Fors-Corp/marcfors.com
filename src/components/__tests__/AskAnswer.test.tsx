import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AskAnswer } from "@/components/AskAnswer";

describe("AskAnswer", () => {
  it("renders bold, list items, and https links", () => {
    render(
      <AskAnswer
        text={[
          "Marc Fors is an engineer (about.md).",
          "",
          "- **Focus:** LLM agents (about.md).",
          "- Contact: [site](https://marcfors.com) (about.md).",
        ].join("\n")}
      />,
    );

    expect(screen.getByText("Focus:", { exact: false }).tagName).toBe("STRONG");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]!).getByText("Focus:")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "site" });
    expect(link).toHaveAttribute("href", "https://marcfors.com");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const cites = screen.getAllByRole("link", { name: "about.md" });
    expect(cites.length).toBeGreaterThan(0);
    expect(cites[0]).toHaveAttribute("href", "/#intro");
  });

  it("highlights bare https links and corpus citations", () => {
    render(
      <AskAnswer text="Portfolio: https://marcfors.com. See work/mensura.md." />,
    );
    expect(screen.getByRole("link", { name: "https://marcfors.com" })).toHaveAttribute(
      "href",
      "https://marcfors.com",
    );
    const source = screen.getByRole("link", { name: "work/mensura.md" });
    expect(source).toHaveAttribute("href", "/work/mensura");
    expect(source).toHaveClass("ask-source");
  });

  it("highlights CV PDF citations as links to the CV download control", () => {
    render(
      <AskAnswer
        locale="es"
        text="Experiencia en Dynatrace (cv/marc-fors-cv.pdf) y contacto (contact.md)."
      />,
    );
    const cv = screen.getByRole("link", { name: "cv/marc-fors-cv.pdf" });
    expect(cv).toHaveAttribute("href", "/es/cv#cv-download");
    expect(cv).toHaveClass("ask-source");
    const contact = screen.getByRole("link", { name: "contact.md" });
    // Next.js Link may normalize `/es/#contact` to `/es#contact`.
    expect(contact.getAttribute("href")).toMatch(/^\/es\/?#contact$/);
    expect(contact).toHaveClass("ask-source");
  });

  it("notifies when a source link is opened", async () => {
    const user = userEvent.setup();
    const onSourceNavigate = vi.fn();
    render(<AskAnswer text="See experience.md." onSourceNavigate={onSourceNavigate} />);
    await user.click(screen.getByRole("link", { name: "experience.md" }));
    expect(onSourceNavigate).toHaveBeenCalledOnce();
  });

  it("links the public mailbox and no other address", () => {
    render(<AskAnswer text="Write to developer@marcfors.com. Not to someone@example.com." />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "mailto:developer@marcfors.com");
    expect(links[0]).toHaveTextContent(/^developer@marcfors\.com$/);
  });

  it("does not interpret raw HTML", () => {
    const { container } = render(
      <AskAnswer text={'Hello <script>alert(1)</script> **there**'} />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(screen.getByText(/Hello <script>alert\(1\)<\/script>/)).toBeInTheDocument();
    expect(screen.getByText("there").tagName).toBe("STRONG");
  });
});
