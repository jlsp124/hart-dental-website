import family from "../assets/family.webp";
import brush from "../assets/brush.webp";
import smile from "../assets/smile.webp";
import care from "../assets/care.webp";
import type { Service } from "./services";

export const categories = {
  Prevent: { title: "Family & preventive", image: brush },
  Restore: { title: "Restorative & cosmetic", image: smile },
  Comfort: { title: "Comfort & urgent care", image: care }
};

export function serviceImage(service: Service) {
  return service.slug.startsWith("childrens-") ? family : categories[service.category].image;
}

export const firstVisit = [
  {
    question: "Is Hart Dental accepting new patients?",
    answer: "Yes. We welcome new patients of all ages at our Prince George office. Call 250-962-5351 to arrange your first visit."
  },
  {
    question: "What should I bring?",
    answer: "Please bring identification, your dental benefits information and a list of your medications. If you’re changing dentists, have your previous office’s contact details handy so we can discuss transferring records."
  },
  {
    question: "How do payment and insurance work?",
    answer: "Payment is due at your visit. Your insurer determines what your plan covers, and you’re responsible for any remaining balance. Ask us about estimates or payment arrangements before your appointment."
  },
  {
    question: "Can I come in after work or on a Saturday?",
    answer: "Yes. Hart Dental is open until 6 p.m. on Wednesdays and Thursdays, and from 9 a.m. to 3 p.m. on Saturdays. Call to check availability."
  },
  {
    question: "What if I’m nervous about the appointment?",
    answer: "Let us know when you book. Tell us what has helped in the past, or ask us to talk you through each step. We can also discuss sedation options with you."
  },
  {
    question: "What languages does the team speak?",
    answer: "Our team speaks English and Punjabi. Let us know your preference when you book."
  }
];

export const reviews = [
  "Dr. Jas Pahal is such a kind and compassionate dentist. He really cares about patient care. He will do his absolute best, as he has with me. Also I love the staff at Hart Dental, everyone is so warm and welcoming. I felt 100% taken care of.",
  "The dentist is very kind, patient, and considerate. She frequently asked how I was feeling and ensured to remind me that if I had any problems or felt uncomfortable at all to raise my hand and she will stop. The hygienist and all assistants are also very friendly and helpful!",
  "Dr. Jas Pahal is very professional and explains everything clearly and he made sure I was calm and comfortable. The staff is accommodating, respectful, and kind. The office has a pleasant atmosphere."
];
