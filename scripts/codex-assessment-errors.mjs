// User-facing diagnostics contain classifications, never raw provider payloads,
// credentials, learner text or account identifiers.
export function assessmentError(error) {
 const text=JSON.stringify(error||{}).toLowerCase();
 if(/model_not_found|model_not_in_accessible_catalog|not supported when using codex/.test(text))return 'Model chấm bài chưa được tài khoản ChatGPT hỗ trợ. Khởi động lại IELTS Studio để chọn model khả dụng rồi bấm Thử lại; bài đã lưu.';
 if(/insufficient_quota|usage.?limit|usage.?cap|usage.?exceeded|quota.?exceeded/.test(text))return 'Tài khoản ChatGPT đã chạm hạn mức sử dụng Codex. Chờ hạn mức được làm mới rồi bấm Thử lại; bài đã lưu.';
 if(/rate.?limit|too many requests/.test(text))return 'Codex đang giới hạn tốc độ yêu cầu. Chờ một lúc rồi bấm Thử lại; bài đã lưu.';
 if(/unauthorized|unauthenticated|authentication|token.?expired|401|login required/.test(text))return 'Phiên đăng nhập Codex cần được làm mới. Đăng nhập lại Codex bằng ChatGPT rồi bấm Thử lại; bài đã lưu.';
 if(/streamdisconnected|connection|network|timed out|timeout|fetch failed|dns|websocket/.test(text))return 'Kết nối tới Codex bị gián đoạn. Kiểm tra mạng rồi bấm Thử lại; bài và transcript đã lưu.';
 if(/context.?window|context.?length/.test(text))return 'Nội dung vượt giới hạn xử lý của model chấm bài. Bài đã lưu; cần chia nhỏ nội dung trước khi thử lại.';
 return 'Codex dừng lượt chấm trước khi trả đủ kết quả. Bài vẫn lưu trên máy; bấm Thử lại. Chưa có bằng chứng tài khoản hết hạn mức.';
}

export function selectAssessmentModel(models,configured) {
 const available=models.filter(m=>!m.hidden&&typeof m.model==='string'&&m.model);
 const selected=available.find(m=>m.model===configured)||available.find(m=>m.isDefault)||available[0];
 if(!selected)throw new Error('Codex chưa cung cấp model khả dụng cho tài khoản ChatGPT. Đăng nhập lại Codex rồi thử lại; bài đã lưu.');
 const efforts=(selected.supportedReasoningEfforts||[]).map(e=>e.reasoningEffort);
 const effort=efforts.includes('low')?'low':efforts.includes(selected.defaultReasoningEffort)?selected.defaultReasoningEffort:efforts[0];
 return {model:selected.model,...(effort?{effort}:{})};
}
