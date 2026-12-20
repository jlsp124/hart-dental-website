import type { ServiceFaq } from "./services";

export function faqSchema(page: string, questions: ServiceFaq[]) {
  return {
    "@type": "FAQPage",
    "@id": `${page}#questions`,
    isPartOf: { "@id": `${page}#webpage` },
    mainEntity: questions.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer }
    }))
  };
}
