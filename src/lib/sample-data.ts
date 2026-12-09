import type { Resume } from "@/types/resume";
import { createDefaultMetadata, createResumeId } from "@/lib/resumes/defaults";

export function createJohnDoeResume(template: string): Partial<Resume> {
  return {
    personal: {
      fullName: "John Doe",
      jobTitle: "Senior Software Engineer",
      details: [
        { id: createResumeId(), visible: true, type: "email", value: "john.doe@example.com" },
        { id: createResumeId(), visible: true, type: "phone", value: "+1 (555) 123-4567" },
        { id: createResumeId(), visible: true, type: "location", value: "San Francisco, CA" },
        {
          id: createResumeId(),
          visible: true,
          type: "link",
          value: { label: "github.com/johndoe", url: "https://github.com/johndoe" },
        },
        {
          id: createResumeId(),
          visible: true,
          type: "link",
          value: { label: "linkedin.com/in/johndoe", url: "https://linkedin.com/in/johndoe" },
        },
      ],
    },
    sections: [
      {
        id: createResumeId(),
        title: "Experience",
        visible: true,
        content: {
          id: createResumeId(),
          layout: "list",
          items: [
            { id: createResumeId(), visible: true, type: "heading", value: "ABC Tech Corp" },
            { id: createResumeId(), visible: true, type: "sub-heading", value: "Senior Software Engineer" },
            { id: createResumeId(), visible: true, type: "date-range", value: { startDate: "2020-06", endDate: undefined } },
            {
              id: createResumeId(),
              visible: true,
              type: "description",
              value:
                "- Led a team of 5 engineers to build a real-time analytics platform serving 2M+ daily users\n- Reduced API latency by 40% through query optimization and caching strategies\n- Migrated legacy monolith to microservices architecture, improving deployment frequency",
            },
            { id: createResumeId(), visible: true, type: "heading", value: "XYZ Solutions Inc." },
            { id: createResumeId(), visible: true, type: "sub-heading", value: "Software Engineer" },
            { id: createResumeId(), visible: true, type: "date-range", value: { startDate: "2017-03", endDate: "2020-05" } },
            {
              id: createResumeId(),
              visible: true,
              type: "description",
              value:
                "- Built customer-facing dashboard with React and Node.js, increasing user engagement by 25%\n- Implemented CI/CD pipeline reducing release cycles from 2 weeks to 2 days\n- Mentored 3 junior developers through code reviews and pair programming",
            },
          ],
        },
      },
      {
        id: createResumeId(),
        title: "Education",
        visible: true,
        content: {
          id: createResumeId(),
          layout: "list",
          items: [
            { id: createResumeId(), visible: true, type: "heading", value: "University of California, Berkeley" },
            { id: createResumeId(), visible: true, type: "sub-heading", value: "B.S. Computer Science" },
            { id: createResumeId(), visible: true, type: "date-range", value: { startDate: "2013-09", endDate: "2017-05" } },
            {
              id: createResumeId(),
              visible: true,
              type: "description",
              value: "- GPA: 3.8/4.0\n- Dean's List 2015-2017\n- Undergraduate Research in Distributed Systems",
            },
          ],
        },
      },
      {
        id: createResumeId(),
        title: "Skills",
        visible: true,
        content: {
          id: createResumeId(),
          layout: "grid",
          columns: 2,
          items: [
            {
              id: createResumeId(),
              visible: true,
              type: "tags",
              value: { name: "Languages", items: ["TypeScript", "JavaScript", "Python", "Go", "SQL"], display: "pill" },
            },
            {
              id: createResumeId(),
              visible: true,
              type: "tags",
              value: { name: "Frontend", items: ["React", "Next.js", "Tailwind CSS", "Redux", "GraphQL"], display: "pill" },
            },
            {
              id: createResumeId(),
              visible: true,
              type: "tags",
              value: { name: "Backend", items: ["Node.js", "PostgreSQL", "Redis", "Docker", "AWS"], display: "pill" },
            },
            {
              id: createResumeId(),
              visible: true,
              type: "tags",
              value: { name: "Tools", items: ["Git", "GitHub Actions", "Kubernetes", "Terraform", "Datadog"], display: "pill" },
            },
          ],
        },
      },
      {
        id: createResumeId(),
        title: "Professional Summary",
        visible: true,
        content: {
          id: createResumeId(),
          layout: "list",
          items: [
            {
              id: createResumeId(),
              visible: true,
              type: "description",
              value:
                "Senior Software Engineer with 7+ years of experience building scalable web applications and leading engineering teams. Passionate about clean architecture, developer experience, and mentoring. Proven track record of delivering high-impact products used by millions of users.",
            },
          ],
        },
      },
    ],
    metadata: {
      ...createDefaultMetadata(template),
      templateConfig: undefined,
    },
  };
}
