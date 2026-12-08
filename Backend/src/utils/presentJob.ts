/** Shape of a job sent to the browser. Fills in values that older jobs do not have. */
export function presentJob(job: any) {
    const { employeeId, __v, ...rest } = job;
    const past = job.deadline && new Date(job.deadline).getTime() + 24 * 60 * 60 * 1000 <= Date.now();
    return {
        ...rest,
        title: job.title || "Open position",
        company: employeeId?.companyName || job.companyInfo?.slice(0, 60) || "Company",
        isOpen: job.isOpen !== false && !past,
    };
}
