export type AssessmentQuestion = {
  question: string;
  options: string[];
  correctOption: number;
  explanation: string;
};

export const assessmentQuestions: AssessmentQuestion[] = [
  {
    question: "Kinerja masa lalu sebuah reksa dana…",
    options: [
      "menjamin kinerja masa depan",
      "tidak menjamin kinerja masa depan",
      "hanya berlaku untuk reksa dana saham",
      "ditetapkan oleh OJK",
    ],
    correctOption: 1,
    explanation:
      "Kinerja masa lalu adalah informasi historis, bukan janji atau jaminan atas hasil di masa depan.",
  },
  {
    question: "Dibandingkan reksa dana saham, reksa dana pasar uang umumnya…",
    options: [
      "mengalami fluktuasi lebih tajam",
      "mengalami fluktuasi lebih kecil",
      "tidak pernah berubah nilainya",
      "dijamin tidak mengalami penurunan",
    ],
    correctOption: 1,
    explanation:
      "Instrumen jangka pendek pada reksa dana pasar uang umumnya memiliki fluktuasi lebih kecil, tetapi tetap memiliki risiko.",
  },
];
