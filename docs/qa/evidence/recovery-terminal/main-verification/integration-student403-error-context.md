# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: branching-terminal-consistency.spec.ts >> Terminal A real editor/player/review/statistics vi 1024
- Location: tests\e2e\branching-terminal-consistency.spec.ts:132:3

# Error details

```
Test timeout of 90000ms exceeded.
```

```
Error: page.waitForResponse: Test timeout of 90000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=f8e3]:
  - link "Bỏ qua tới nội dung chính" [ref=f8e4] [cursor=pointer]:
    - /url: "#main-content"
  - complementary "Thanh điều hướng" [ref=f8e5]:
    - generic [ref=f8e6]:
      - link "EduBranch AI" [ref=f8e7] [cursor=pointer]:
        - /url: /student
      - generic [ref=f8e13]: Không gian sinh viên
    - navigation "Điều hướng chính" [ref=f8e14]:
      - list [ref=f8e15]:
        - listitem [ref=f8e16]:
          - link "Tình huống" [ref=f8e17] [cursor=pointer]:
            - /url: /student/cases/69d75176-196a-4e2a-b75d-01f3a02b5fe1/branching-play
        - listitem [ref=f8e22]:
          - link "Lịch sử lần làm" [ref=f8e23] [cursor=pointer]:
            - /url: /student/cases/69d75176-196a-4e2a-b75d-01f3a02b5fe1/history
        - listitem [ref=f8e28]:
          - link "Journey Review" [disabled] [ref=f8e29]
    - generic [ref=f8e34]:
      - button "Thu gọn" [expanded] [ref=f8e35]
      - generic [ref=f8e38]:
        - generic [ref=f8e39]: RS
        - generic [ref=f8e40]:
          - generic [ref=f8e41]: RCV02 Student
          - generic [ref=f8e42]: student.r02i-mx3c50kk@isolated.edubranch.test
      - button "Đăng xuất" [ref=f8e43]
  - generic [ref=f8e48]:
    - banner [ref=f8e49]:
      - heading "Tình huống" [level=1] [ref=f8e52]
      - generic [ref=f8e53]:
        - button "Tìm kiếm" [ref=f8e54]
        - group "Ngôn ngữ giao diện" [ref=f8e58]:
          - button "VI" [pressed] [ref=f8e59]
          - button "EN" [ref=f8e60]
        - button "Thông báo" [ref=f8e61]
        - link "Cài đặt" [ref=f8e65] [cursor=pointer]:
          - /url: /student/settings
        - link "Tài khoản của tôi" [ref=f8e68] [cursor=pointer]:
          - /url: /student/profile
          - generic [ref=f8e69]: RS
    - main [ref=f8e70]:
      - alert [ref=f8e71]:
        - generic [ref=f8e72]:
          - heading "Tình huống chưa được mở" [level=2] [ref=f8e76]
          - paragraph [ref=f8e77]: Tình huống này chưa được giảng viên xuất bản nên bạn chưa thể truy cập.
        - paragraph [ref=f8e78]:
          - text: Mã lỗi 403 · 21:01 — nếu lỗi lặp lại, gửi mã này tới
          - link "support@edubranch.ai" [ref=f8e79] [cursor=pointer]:
            - /url: mailto:support@edubranch.ai
    - contentinfo [ref=f8e80]:
      - generic [ref=f8e81]:
        - generic [ref=f8e82]: © 2026 EduBranch AI
        - generic [ref=f8e83]: Chính sách bảo mật
        - generic [ref=f8e84]: Điều khoản sử dụng
        - link "support@edubranch.ai" [ref=f8e85] [cursor=pointer]:
          - /url: mailto:support@edubranch.ai
      - generic [ref=f8e86]: Đồ án C1SE.65 · Trường Đại học Duy Tân
```

# Test source

```ts
  96  |       await route.abort("blockedbyclient");
  97  |       return;
  98  |     }
  99  |     await route.continue();
  100 |   });
  101 | }
  102 | 
  103 | test("outbound target guard blocks a wrong backend before any mutation reaches transport", async ({ page }) => {
  104 |   let mutations = 0;
  105 |   const server = createServer((request, response) => {
  106 |     if (request.method === "POST") mutations++;
  107 |     response.writeHead(200, { "Content-Type": "text/html" });
  108 |     response.end("<title>Isolated guard probe</title>");
  109 |   });
  110 |   await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  111 |   try {
  112 |     const address = server.address();
  113 |     if (!address || typeof address === "string") throw new Error("Local guard probe did not bind");
  114 |     const wrongOrigin = `http://127.0.0.1:${address.port}`;
  115 |     await page.goto(wrongOrigin);
  116 |     const blocked: string[] = [];
  117 |     await protectApiTarget(page, "http://127.0.0.1:1/api/v1", blocked);
  118 |     const failed = await page.evaluate(async url => {
  119 |       try { await fetch(url, { method: "POST", body: "guard-probe" }); return false; }
  120 |       catch { return true; }
  121 |     }, `${wrongOrigin}/api/v1/guard-probe`);
  122 |     expect(failed).toBe(true);
  123 |     expect(blocked).toEqual(["Frontend API target differs from the isolated manifest"]);
  124 |     expect(mutations).toBe(0);
  125 |   } finally {
  126 |     await page.goto("about:blank");
  127 |     await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  128 |   }
  129 | });
  130 | 
  131 | for (const language of ["vi", "en"]) for (const width of [1024, 1280, 1440, 1920]) {
  132 |   test(`Terminal A real editor/player/review/statistics ${language} ${width}`, async ({ page, request }, info) => {
  133 |     test.setTimeout(90000);
  134 |     const { manifest, fixture } = await preflight(request, `${language}-${width}`);
  135 |     await page.setViewportSize({ width, height: 1024 });
  136 |     const jsErrors: string[] = [];
  137 |     page.on("pageerror", error => jsErrors.push(error.message));
  138 |     // Preflight identifies the API and DB; this also prevents a misconfigured frontend
  139 |     // from sending login or later mutations to a different backend.
  140 |     await protectApiTarget(page, manifest.apiURL, jsErrors);
  141 |     const t = (key: string) => copy(language, key);
  142 |     await login(page, manifest, "LECTURER", language);
  143 |     const editorPath = buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: fixture.caseId });
  144 |     let releaseLoad!: () => void;
  145 |     const load = new Promise<void>(resolve => { releaseLoad = resolve; });
  146 |     await page.route(`${manifest.apiURL}/cases/${fixture.caseId}`, async route => { await load; await route.continue(); }, { times: 1 });
  147 |     await page.goto(`${manifest.frontendURL}${editorPath}`);
  148 |     await expect(page.getByRole("main")).toBeVisible();
  149 |     await screenshot(page, info, "editor-loading"); releaseLoad();
  150 |     const situation = page.locator('textarea').first();
  151 |     await expect(situation).toBeVisible();
  152 |     // Removing the last option must not hide the existing recovery control.
  153 |     const removeOption = page.getByRole("button", { name: t("caseReview.branching.deleteOption"), exact: true });
  154 |     await expect(removeOption).toHaveCount(2);
  155 |     await removeOption.first().click();
  156 |     await removeOption.first().click();
  157 |     const addOption = page.getByRole("button", { name: t("caseReview.branching.addOption"), exact: true });
  158 |     await expect(addOption).toBeVisible();
  159 |     await expect(addOption).toBeEnabled();
  160 |     await addOption.click();
  161 |     await expect(removeOption).toHaveCount(1);
  162 |     // Discard only these unsaved test edits; persisted option identities must survive.
  163 |     await page.reload();
  164 |     await expect(removeOption).toHaveCount(2);
  165 |     const edited = `${await situation.inputValue()} ${manifest.runId}-${language}-${width}`;
  166 |     await situation.fill(edited);
  167 |     const saveResponse = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/nodes/${fixture.rootNodeId}`) && r.request().method() === "PUT");
  168 |     const reviewed = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/status`) && r.request().method() === "PATCH");
  169 |     await page.getByRole("button", { name: t("caseReview.bar.saveAndReview"), exact: true }).click();
  170 |     expect((await saveResponse).status()).toBe(200); expect((await reviewed).status()).toBe(200);
  171 |     await page.reload(); await expect(situation).toHaveValue(edited);
  172 |     await expect(page.getByText(t("caseReview.branching.treeValid"), { exact: true })).toBeVisible();
  173 |     const token = await page.evaluate(() => JSON.parse(localStorage.getItem("edubranch-auth")!).state.accessToken as string);
  174 |     const headers = { Authorization: `Bearer ${token}` };
  175 |     const saved = (await (await request.get(`${manifest.apiURL}/cases/${fixture.caseId}`, { headers })).json()).data;
  176 |     expect(saved.nodes.find((n: { id: string }) => n.id === fixture.rootNodeId).options.find((o: { id: string }) => o.id === fixture.optionId).next_node_id).toBe(fixture.terminalNodeId);
  177 |     await screenshot(page, info, "editor-save-reload");
  178 |     const approved = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/status`) && r.request().method() === "PATCH");
  179 |     await page.getByRole("button", { name: t("caseReview.bar.approve"), exact: true }).click();
  180 |     expect((await approved).status()).toBe(200);
  181 |     await page.getByRole("button", { name: t("caseReview.bar.publishForStudents"), exact: true }).click();
  182 |     await screenshot(page, info, "publish-dialog");
  183 |     const published = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/status`) && r.request().method() === "PATCH");
  184 |     await page.getByRole("dialog").getByRole("button", { name: t("caseReview.publishModal.confirm"), exact: true }).click();
  185 |     expect((await published).status()).toBe(200);
  186 |     const invalid = (await (await request.get(`${manifest.apiURL}/cases/${manifest.invalidCaseId}`, { headers })).json()).data;
  187 |     for (const status of invalid.status === "DRAFT" ? ["REVIEWED", "APPROVED"] : []) {
  188 |       expect((await request.patch(`${manifest.apiURL}/cases/${manifest.invalidCaseId}/status`, { headers, data: { status } })).status()).toBe(200);
  189 |     }
  190 |     expect((await request.patch(`${manifest.apiURL}/cases/${manifest.invalidCaseId}/status`, { headers, data: { status: "PUBLISHED" } })).status()).toBe(400);
  191 |     await page.goto(`${manifest.frontendURL}${buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: manifest.invalidCaseId })}`);
  192 |     await expect(page.getByText(t("caseReview.branching.treeValid"), { exact: true })).toHaveCount(0);
  193 |     await screenshot(page, info, "invalid-graph");
  194 |     await login(page, manifest, "STUDENT", language);
  195 |     await page.goto(`${manifest.frontendURL}${buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: fixture.caseId })}`);
> 196 |     const started = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/branching-attempts`) && r.request().method() === "POST");
      |                          ^ Error: page.waitForResponse: Test timeout of 90000ms exceeded.
  197 |     await page.getByRole("button", { name: t("g5.player.startFirst"), exact: true }).click();
  198 |     const startedResponse = await started; expect(startedResponse.status()).toBe(201);
  199 |     const attemptId = (await startedResponse.json()).data.id;
  200 |     await page.getByRole("radio").first().click();
  201 |     await screenshot(page, info, "player-decision");
  202 |     const chosen = page.waitForResponse(r => r.url().endsWith(`/branching-attempts/${attemptId}/step`) && r.request().method() === "POST");
  203 |     await page.getByRole("button", { name: t("g5.player.chooseOption").replace("{{key}}", "A"), exact: true }).click();
  204 |     const doneResponse = await chosen; expect(doneResponse.status()).toBe(201);
  205 |     const done = (await doneResponse.json()).data;
  206 |     expect(done).toMatchObject({ currentNodeId: fixture.terminalNodeId, outcomeNodeId: fixture.terminalNodeId, isCompleted: true });
  207 |     await screenshot(page, info, "terminal-outcome");
  208 |     await page.getByRole("button", { name: t("g5.player.toReview"), exact: true }).click();
  209 |     await expect(page).toHaveURL(new RegExp(`/attempt/${attemptId}/review$`));
  210 |     await expect(page.getByText(done.steps[0].consequence, { exact: true }).first()).toBeVisible();
  211 |     await screenshot(page, info, "journey-review");
  212 |     await page.goto(`${manifest.frontendURL}${editorPath}`);
  213 |     // PrivateRoute renders ForbiddenPage inline at the requested URL; it does not redirect to /403.
  214 |     await expect(page.getByRole("heading", { name: t("states.forbidden.title"), exact: true })).toBeVisible();
  215 |     await expect(page).toHaveURL(`${manifest.frontendURL}${editorPath}`);
  216 |     await screenshot(page, info, "student-inline-403");
  217 |     await login(page, manifest, "LECTURER", language);
  218 |     const stats = await request.get(`${manifest.apiURL}/cases/${fixture.caseId}/statistics`, { headers });
  219 |     expect(stats.status()).toBe(200);
  220 |     const aggregate = (await stats.json()).data.branching;
  221 |     expect(aggregate).toMatchObject({ totalAttempts: 1, completedAttempts: 1 });
  222 |     expect(aggregate.outcomes.find((o: { nodeId: string }) => o.nodeId === fixture.terminalNodeId)).toMatchObject({ count: 1, percentage: 100 });
  223 |     await page.goto(`${manifest.frontendURL}${PATHS.LECTURER.STATISTICS}`);
  224 |     await page.getByRole("combobox", { name: t("g4.stats.filters.course"), exact: true }).selectOption(manifest.courseId);
  225 |     const statsResponse = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/statistics`) && r.request().method() === "GET");
  226 |     await page.getByRole("combobox", { name: t("g4.stats.filters.case"), exact: true }).selectOption(fixture.caseId);
  227 |     expect((await statsResponse).status()).toBe(200);
  228 |     await expect(page.getByText(done.outcomeNode.situation, { exact: true }).first()).toBeVisible();
  229 |     await screenshot(page, info, "statistics");
  230 |     expect(jsErrors).toEqual([]);
  231 |   });
  232 | }
  233 | 
```