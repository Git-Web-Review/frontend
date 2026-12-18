// A small, realistic data set answered by the mock API of the layout check.

const at = "2026-12-01T10:00:00.000Z";

const person = (id: string, email: string, nickname: string | null) => ({
  id,
  email,
  hostname: email.split("@")[0],
  nickname,
  mailNotificationsEnabled: true,
  ircNotificationsEnabled: false,
  webhookNotificationsEnabled: false,
  hasProfileImage: false,
  profileImageUrl: null,
});

const alice = person("u1", "alice.martin@example.com", "alice");
const bob = person("u2", "bob.durand@example.com", "bob");
const carol = person("u3", "carol.petit@example.com", null);
const dave = person("u4", "dave.leroy@example.com", "dave");

// The reader is a reviewer of r1, the view the skeleton draws; the check
// makes them an admin for the admin pages (GET /__role?role=ADMIN).
export const me = {
  id: "u3",
  firebaseUid: "uid-1",
  email: carol.email,
  hostname: carol.hostname,
  role: "USER",
  createdAt: at,
  updatedAt: at,
  settings: null,
  profileImage: null,
};

const patch = (lines: number) =>
  [
    `@@ -10,${lines} +10,${lines + 2} @@ static int port_init(struct port *port)`,
    ...Array.from({ length: lines }, (_, index) =>
      index % 5 === 2
        ? `-\told_call(port, ${index});`
        : index % 5 === 3
          ? `+\tnew_call(port, ${index}, flags);`
          : `\tport->queue[${index}] = rte_ring_create(name, size, socket, 0);`,
    ),
  ].join("\n");

const file = (path: string, lines: number) => ({
  path,
  oldPath: null,
  status: "modified",
  additions: Math.ceil(lines / 5),
  deletions: Math.floor(lines / 5),
  patch: patch(lines),
});

const commit = (
  id: string,
  position: number,
  title: string,
  files: ReturnType<typeof file>[],
) => ({
  id,
  reviewId: "r1",
  hash: `${id}a1b2c3d4e5f60718293a4b5c6d7e8f9012345678`.slice(0, 40),
  title,
  status: position === 0 ? "ACKED" : "IN_REVIEW",
  position,
  patchId: null,
  changeKind: "NEW",
  signedOffByName: "Alice Martin",
  signedOffByEmail: alice.email,
  fixesHash: null,
  fixesTitle: null,
  rawMessage: `${title}\n\nThe port queues were created before the device was\nconfigured, so a restart lost them.\n\nSigned-off-by: Alice Martin <${alice.email}>`,
  // The list endpoints send files without patches; the diff endpoint fills them.
  gitDiff: { files: files.map((item) => ({ ...item, patch: "" })) },
  acks:
    position === 0
      ? [
          {
            id: "a1",
            reviewCommitId: id,
            userId: "u2",
            acknowledgedAt: at,
            user: bob,
          },
        ]
      : [],
  fileViews: [],
  createdAt: at,
});

const files = [
  file("drivers/net/port/port_init.c", 24),
  file("drivers/net/port/port_queue.h", 8),
  file("lib/ring/rte_ring.c", 14),
];

const reviewer = (user: ReturnType<typeof person>, acked: boolean) => ({
  id: `rv-${user.id}`,
  reviewId: "r1",
  userId: user.id,
  requestedAt: at,
  acknowledgedAt: acked ? at : null,
  user,
});

const review = (id: string, title: string, index: number) => ({
  id,
  gitwebUrl: `https://git.example.com/?p=dpdk.git;a=shortlog;h=refs/heads/fix-${index}`,
  gitwebProjectUrl: "https://git.example.com/?p=dpdk.git",
  title,
  description:
    "Create the port queues once the device is configured.\n\nWithout it a port restart loses every queue and traffic stops until the next reboot.",
  status: index % 3 === 0 ? "IN_REVIEW" : "PENDING",
  version: index % 2 ? 2 : 1,
  ownerId: "u1",
  owner: alice,
  projectOwnerIds: [],
  sourceProject: "dpdk.git",
  sourceBranch: `fix-port-queues-${index}`,
  sourceCommit: "9f8e7d6c5b4a39281706f5e4d3c2b1a098765432",
  gitwebTitle: title,
  gitwebLog: null,
  gitwebRawHtml: null,
  gitwebSnapshot: null,
  gitwebFetchedAt: at,
  gitwebFetchError: null,
  createdAt: at,
  updatedAt: at,
  commits: [
    commit(`c1${id}`, 0, "net/port: create the queues after configure", files),
    commit(
      `c2${id}`,
      1,
      "ring: keep the socket id of a recreated ring",
      files.slice(2),
    ),
  ],
  reviewers: [
    reviewer(bob, true),
    reviewer(carol, false),
    reviewer(dave, false),
  ],
  fieldValues: [],
});

const titles = [
  "net/port: create the queues after the device is configured",
  "ring: keep the socket id when a ring is recreated",
  "eal: fix the hugepage count on hot-plugged sockets",
  "doc: describe the new port restart sequence",
  "test: cover the queue recreation after a port restart",
];
const reviews = titles.map((title, index) =>
  review(index ? `r${index + 1}` : "r1", title, index),
);

const page = (items: unknown[]) => ({
  items,
  page: 1,
  limit: 20,
  total: items.length,
  totalPages: 1,
});

const comment = (
  id: string,
  number: number,
  author: ReturnType<typeof person>,
  filePath: string | null,
  message: string,
  extra = {},
) => ({
  id: `m${id}`,
  commentId: id,
  commentNumber: number,
  reviewId: "r1",
  commitHash: filePath ? reviews[0].commits[0].hash : null,
  filePath,
  lineNumber: filePath ? 12 : null,
  side: "AFTER",
  author,
  done: false,
  doneBy: null,
  doneAt: null,
  message,
  mentions: [],
  createdAt: at,
  ...extra,
});

const comments = [
  comment(
    "k1",
    1,
    bob,
    null,
    "Looks good overall, two remarks on the queue handling below.",
  ),
  comment(
    "k2",
    2,
    carol,
    "drivers/net/port/port_init.c",
    "Should this also free the old ring when the size changes?",
  ),
  comment(
    "k3",
    3,
    dave,
    "drivers/net/port/port_init.c",
    "The flags argument is never checked here, is that on purpose?",
  ),
  comment(
    "k4",
    4,
    bob,
    "lib/ring/rte_ring.c",
    "Nit: the socket id could come from the port itself.",
  ),
];

const notification = (index: number) => ({
  id: `n${index}`,
  type: "TEXT",
  payload: {
    title: `Maintenance ${index}`,
    message: "The build servers restart tonight at 22:00.",
  },
  seen: index > 1,
  createdAt: at,
});

const snippetContent = [
  "commit 9f8e7d6c5b4a39281706f5e4d3c2b1a098765432",
  `Author: Alice Martin <${alice.email}>`,
  "Date:   Mon Dec 1 10:00:00 2026 +0100",
  "",
  "    net/port: create the queues after configure",
  "",
  ...files.flatMap((item) => [
    `diff --git a/${item.path} b/${item.path}`,
    `--- a/${item.path}`,
    `+++ b/${item.path}`,
    item.patch,
  ]),
].join("\n");

const snippet = {
  id: "s1",
  title: "net/port: create the queues after configure",
  name: "Port queue fix",
  description: "The fix discussed this morning.",
  repository: null,
  gitwebUrl: null,
  sourceProject: "dpdk.git",
  sourceBranch: "fix-port-queues",
  owner: alice,
  createdAt: at,
  expiresAt: "2027-01-01T10:00:00.000Z",
};

const settings = {
  id: "g1",
  allowedOAuthDomains: ["example.com", "example.org"],
  appName: "Code Review",
  notificationPurgeEnabled: true,
  notificationPurgeIntervalMinutes: 60,
  notificationPurgeAfterDays: 30,
  reviewAutoCloseEnabled: false,
  reviewAutoCloseIntervalMinutes: 1440,
  createdAt: at,
  updatedAt: at,
};

const users = [alice, bob, carol, dave].map((user, index) => ({
  ...me,
  id: user.id,
  email: user.email,
  hostname: user.hostname,
  role: index ? "USER" : "ADMIN",
}));

/** The answer of a GET, by path without the /v1 prefix; null when unknown. */
export function answer(
  path: string,
  query: URLSearchParams,
  role: string,
): unknown {
  const routes: [RegExp, () => unknown][] = [
    [/^\/me$/, () => ({ ...me, role })],
    [/^\/branding$/, () => ({ appName: "Code Review", logo: null })],
    [
      /^\/notifications$/,
      () => ({ ...page([1, 2, 3, 4].map(notification)), pageSize: 50 }),
    ],
    [
      /^\/reviews\/dashboard$/,
      () => ({
        owned: page(reviews),
        assigned: page(reviews.slice(1, 4)),
        done: page([]),
        all: null,
        projects: [],
      }),
    ],
    [/^\/reviews\/r1$/, () => reviews[0]],
    [/^\/reviews\/r1\/comments$/, () => comments],
    [
      /^\/reviews\/r1\/commits\/[^/]+\/diff$/,
      () => ({
        files: files.filter((item) => query.getAll("path").includes(item.path)),
      }),
    ],
    [
      /^\/review-fields$/,
      () => [
        {
          id: "f1",
          name: "Ticket",
          type: "LINK",
          createdAt: at,
          updatedAt: at,
        },
      ],
    ],
    [/^\/commit-log-link-rules$/, () => []],
    [/^\/snippet-link-rules$/, () => []],
    [/^\/snippets$/, () => [snippet]],
    [/^\/snippets\/s1$/, () => ({ ...snippet, content: snippetContent })],
    [/^\/snippets\/s1\/comments$/, () => []],
    [/^\/admin\/settings$/, () => settings],
    [/^\/admin\/users$/, () => users],
    [/^\/admin\/admins$/, () => [{ email: alice.email, createdAt: at }]],
    [/^\/admin\/service-accounts$/, () => []],
    [/^\/gitweb-url-rules$/, () => []],
  ];
  return routes.find(([pattern]) => pattern.test(path))?.[1]() ?? null;
}
