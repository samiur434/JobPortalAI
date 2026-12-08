import "./setup"; // first: the settings are read on import
import assert from "node:assert/strict";
import { test } from "node:test";
import { embed, average } from "../src/services/embeddings";
import { matchCvToJob, Profile } from "../src/services/matching";
import { describeMatch } from "../src/services/llm";
import { extractSkills } from "../src/utils/skills";
import { redactContacts, splitPassages, splitRequirements } from "../src/utils/text";

const profile = async (text: string, split: (t: string) => string[]): Promise<Profile> => {
    const parts = split(text);
    const vectors = await embed(parts);
    return { text, embedding: average(vectors), chunks: parts.map((t, i) => ({ text: t, vector: vectors[i] })), skills: extractSkills(text) };
};

const JOB = "2 years of experience with Node.js\nStrong React skills\nExperience with MongoDB\nFamiliar with Docker and Kubernetes\nDegree in Computer Science";
const DEVELOPER = "• Built REST APIs with Node.js and MongoDB\n• Developed interfaces in React and TypeScript\nB.Sc. in Computer Science, 2021";
const ACCOUNTANT = "• Prepared monthly financial statements and VAT returns\n• Managed accounts payable in Tally\nBBA in Accounting, 2020";

test("a relevant CV scores far above an unrelated one", async () => {
    const job = await profile(JOB, splitRequirements);
    const developer = matchCvToJob(job, await profile(DEVELOPER, splitPassages));
    const accountant = matchCvToJob(job, await profile(ACCOUNTANT, splitPassages));
    assert.ok(developer.score >= 60, `developer scored ${developer.score}`);
    assert.ok(accountant.score <= 25, `accountant scored ${accountant.score}`);
});

test("requirements are rated with evidence, and missing skills are reported", async () => {
    const match = matchCvToJob(await profile(JOB, splitRequirements), await profile(DEVELOPER, splitPassages));
    const find = (word: string) => match.requirements.find((r) => r.text.includes(word))!;
    assert.equal(find("Node.js").status, "met");
    assert.match(find("Node.js").evidence!, /Node\.js/);
    assert.notEqual(find("Docker").status, "met");
    assert.deepEqual(match.missingSkills, ["Docker", "Kubernetes"]);
    assert.match(describeMatch(match), /of 5 requirements/);
});

test("skills are whole words, not fragments or ordinary English", () => {
    assert.deepEqual(extractSkills("JavaScript developer"), ["JavaScript"]);
    assert.deepEqual(extractSkills("You react quickly and excel in teams"), []);
    assert.deepEqual(extractSkills("Analysed sales data"), []);
    assert.deepEqual(extractSkills("C++, C# and Node.js."), ["C++", "C#", "Node.js"]);
});

test("requirements split on lines, bullets and sentences", () => {
    assert.deepEqual(splitRequirements("Education:\n1. BSc degree\n• 3+ years in sales"), ["BSc degree", "3+ years in sales"]);
    assert.deepEqual(splitRequirements("3+ years of SQL"), ["3+ years of SQL"]);
});

test("contact details are removed", () => {
    assert.equal(redactContacts("a.b@mail.com, +880 1700-000000, 2019 - 2021"), "[email], [phone], 2019 - 2021");
});
