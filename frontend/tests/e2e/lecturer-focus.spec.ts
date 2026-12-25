import { expect, test } from "@playwright/test";

for (const width of [390,1440]) {
  test.describe(`Lecturer feedback and uploads at ${width}px`, () => {
    test.use({viewport:{width,height:844}});
    test.beforeEach(async ({page})=>{
      await page.addInitScript(()=>{
        localStorage.setItem("edubranch-lang","vi");
        const user={id:"lecturer",role:"LECTURER",lecturerVerificationStatus:"APPROVED",fullName:"QA Teacher"};
        sessionStorage.setItem("edubranch-auth",JSON.stringify({state:{user,accessToken:"fixture",isAuthenticated:true,rememberMe:false},version:0}));
      });
    });
    test("history and inspector are scoped to one student, feedback counts letters",async({page})=>{
      const items=["An","Bình","An"].map((studentName,i)=>({
        studentName, studentId:studentName, targetId:"t"+i, targetType:"BRANCHING_STUDY",
        courseId:"c1",courseName:"Marketing",courseCode:"MKT",caseId:"case",caseTitle:"Bài tập "+i,
        learningMode:"BRANCHING_STUDY",feedbackStatus:"PENDING",submittedAt:`2026-11-0${i+1}T00:00:00Z`,attemptNumber:i+1,
      }));
      await page.route("**/api/**",r=>r.fulfill({json:{data:r.request().url().includes("lecturer-feedback/submissions")?{items}:[]}}));
      await page.goto("/lecturer/feedback");
      const rows=page.locator("main tbody tr");
      await expect(rows).toHaveCount(2);
      await page.getByRole("button",{name:/Xem 2 lần nộp/}).click();
      await expect(page.locator("main")).not.toContainText("Bình");
      await rows.first().click();
      await expect(page.locator("#student-attempt option")).toHaveCount(2);
      await expect(page.locator("main")).not.toContainText("Bình");
      const submit=page.getByRole("button",{name:"Gửi nhận xét",exact:true});
      const input=page.locator("main textarea").first();
      await input.fill("abcdefghij 123! 😊");
      await expect(submit).toBeDisabled();
      await input.fill("abcdefghijđ");
      await expect(submit).toBeEnabled();
      await page.locator("#student-attempt").selectOption({index:1});
      await expect(input).toHaveValue("");
      await page.locator("#student-attempt").selectOption({index:0});
      await expect(input).toHaveValue("abcdefghijđ");
    });
    test("rejects oversized files before POST, transfers once and reports readiness",async({page})=>{
      // Playwright fulfills requests without transporting bytes. Supply the browser progress event.
      await page.addInitScript(() => {
        const send = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.send = function(body) {
          send.call(this, body);
          if (body instanceof FormData) setTimeout(() =>
            this.upload.dispatchEvent(new ProgressEvent("progress", {loaded: 500, total: 500, lengthComputable: true})), 100);
        };
      });
      let writes=0, saved=false, ready=false;
      await page.route("**/api/**", async r=>{
        const req=r.request(),path=new URL(req.url()).pathname;
        const item={id:"mat",course_id:"c1",original_filename:"lecture.pdf",size_bytes:500,mime_type:"application/pdf",uploaded_at:new Date().toISOString(),processing_status:ready?"COMPLETED":"PENDING"};
        if(req.method()==="POST"&&path.endsWith("/materials")){
          writes++;
          expect(req.headers().prefer).toBe("respond-async");
          await new Promise(resolve=>setTimeout(resolve,1800));
          saved=true;
          return r.fulfill({json:{data:item}});
        }
        const data=path.endsWith("/courses/c1")?{id:"c1",name:"Marketing",active:true,course_code:"MKT"}:
          path.endsWith("/materials")&&saved?[item]:[];
        return r.fulfill({json:{data}});
      });
      await page.goto("/lecturer/courses/c1/materials");
      await page.getByRole("button",{name:"Chọn tài liệu"}).click();
      const dialog=page.getByRole("dialog"), file=dialog.locator("input[type=file]");
      await file.evaluate(node=>{
        const dt=new DataTransfer();
        dt.items.add(new File([new ArrayBuffer(52428801)],"large.pdf",{type:"application/pdf"}));
        (node as HTMLInputElement).files=dt.files;
        node.dispatchEvent(new Event("change",{bubbles:true}));
      });
      await expect(dialog.getByText(/Không thể gửi tệp trên/)).toBeVisible();
      expect(writes).toBe(0);
      await dialog.getByRole("button",{name:/Bỏ large/}).click();
      await file.setInputFiles({name:"lecture.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4")});
      await dialog.getByRole("button",{name:"Tải lên 1 tệp"}).click();
      await expect(page.getByText(/Đã gửi tệp/)).toBeVisible();
      await expect(page.getByText(/Đã tải lên 1 tệp/)).toBeVisible();
      ready=true;
      await expect(page.getByText("lecture.pdf đã sẵn sàng.")).toBeVisible({timeout:7500});
      expect(writes).toBe(1);
    });
  });
}
