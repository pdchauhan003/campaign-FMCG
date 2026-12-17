import dns from "node:dns/promises";

/**
 * Check free DNS records (MX, SPF, DMARC) for an email address's domain.
 */
export const checkDomainDns = async (email = "") => {
    const domain = email.toLowerCase().split("@")[1]?.trim();
    if (!domain) {
        return { mx: false, spf: false, dmarc: false, checkedAt: new Date() };
    }

    const [mxResult, spfResult, dmarcResult] = await Promise.allSettled([
        dns.resolveMx(domain),
        dns.resolveTxt(domain),
        dns.resolveTxt(`_dmarc.${domain}`)
    ]);

    const mx =
        mxResult.status === "fulfilled" &&
        Array.isArray(mxResult.value) &&
        mxResult.value.length > 0;

    const spf =
        spfResult.status === "fulfilled" &&
        Array.isArray(spfResult.value) &&
        spfResult.value.some((chunks) =>
            chunks.join("").toLowerCase().includes("v=spf1")
        );

    const dmarc =
        dmarcResult.status === "fulfilled" &&
        Array.isArray(dmarcResult.value) &&
        dmarcResult.value.some((chunks) =>
            chunks.join("").toLowerCase().includes("v=dmarc1")
        );

    return {
        mx,
        spf,
        dmarc,
        checkedAt: new Date()
    };
};
