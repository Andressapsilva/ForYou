import assert from "node:assert/strict";
import test from "node:test";
import { FeedbackSubmissionError, submitFeedback } from "../src/lib/feedback.ts";

const feedback = {
  category: "Sugestão",
  email: "pessoa@example.com",
  message: "Adorei criar uma carta.",
};

test("sends feedback to Web3Forms and resolves only on confirmed success", async () => {
  let request;
  await submitFeedback(feedback, "configured-public-key", {
    fetcher: async (url, options) => {
      request = { url, options, body: JSON.parse(options.body) };
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    },
  });

  assert.equal(request.url, "https://api.web3forms.com/submit");
  assert.equal(request.options.method, "POST");
  assert.equal(request.body.access_key, "configured-public-key");
  assert.equal(request.body.category, feedback.category);
  assert.equal(request.body.replyto, feedback.email);
  assert.equal(Object.hasOwn(request.body, "email"), false);
  assert.equal(request.body.message, feedback.message);
  assert.equal(request.body.botcheck, false);
});

test("sends feedback without a reply-to address when email is empty", async () => {
  let requestBody;
  await submitFeedback({ ...feedback, email: "" }, "configured-public-key", {
    fetcher: async (_url, options) => {
      requestBody = JSON.parse(options.body);
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    },
  });

  assert.equal(Object.hasOwn(requestBody, "replyto"), false);
  assert.equal(Object.hasOwn(requestBody, "email"), false);
});

test("does not call Web3Forms without an access key", async () => {
  let called = false;
  await assert.rejects(
    submitFeedback(feedback, " ", {
      fetcher: async () => {
        called = true;
        return new Response();
      },
    }),
    (error) => error instanceof FeedbackSubmissionError && error.code === "missing_access_key",
  );
  assert.equal(called, false);
});

test("does not report success when Web3Forms rejects the submission", async () => {
  await assert.rejects(
    submitFeedback(feedback, "configured-public-key", {
      fetcher: async () => new Response(JSON.stringify({ success: false }), { status: 200 }),
    }),
    (error) => error instanceof FeedbackSubmissionError && error.code === "rejected",
  );
});

test("treats a failed HTTP response as a rejected submission", async () => {
  await assert.rejects(
    submitFeedback(feedback, "configured-public-key", {
      fetcher: async () => new Response(JSON.stringify({ success: true }), { status: 500 }),
    }),
    (error) => error instanceof FeedbackSubmissionError && error.code === "rejected",
  );
});

test("surfaces Web3Forms network failures", async () => {
  await assert.rejects(
    submitFeedback(feedback, "configured-public-key", {
      fetcher: async () => {
        throw new TypeError("Network unavailable");
      },
    }),
    (error) => error instanceof FeedbackSubmissionError && error.code === "network",
  );
});

test("does not submit feedback caught by the honeypot", async () => {
  let called = false;
  await assert.rejects(
    submitFeedback(feedback, "configured-public-key", {
      honeypotFilled: true,
      fetcher: async () => {
        called = true;
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      },
    }),
    (error) => error instanceof FeedbackSubmissionError && error.code === "spam",
  );
  assert.equal(called, false);
});
