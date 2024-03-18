import helpers from "../helpers";

const TWITTER_URL = "https://twitter.com/profilename/status/1234512345123451234";
const X_URL = "https://x.com/profilename/status/1234512345123451234";
const VXTWITTER_URL = "https://vxtwitter.com/profilename/status/1234512345123451234";

describe("Finding Twitter URL tests", () => {
    test("happy path twitter.com", () => {
        expect(helpers.replaceTwitterUrls(TWITTER_URL)).toStrictEqual([TWITTER_URL]);
    });

    test("happy path x.com", () => {
        expect(helpers.replaceTwitterUrls(X_URL)).toStrictEqual([X_URL]);
    });

    test("whitespaces", () => {
        const str = `  \n       ${X_URL}      \n  `;
        expect(helpers.replaceTwitterUrls(str)).toStrictEqual([X_URL]);
    });

    test("extra text", () => {
        const str = `blahblah blah${X_URL}. blahbla`;
        expect(helpers.replaceTwitterUrls(str)).toStrictEqual([X_URL]);
    });

    test("multiple different links", () => {
        const str = [X_URL, "https://google.com/", TWITTER_URL];
        expect(helpers.replaceTwitterUrls(str.join(" "))).toStrictEqual([X_URL, TWITTER_URL]);
    });

    test("multiple links with noise", () => {
        const str = `2.,3131,9348*434@${X_URL}ui3hijbra89*(DhsaU@https://google.com/82137129387123907123091278312907310${TWITTER_URL}twitter.com/profile/status/31209381203812038120381203812038120`;
        expect(helpers.replaceTwitterUrls(str)).toStrictEqual([X_URL, TWITTER_URL]);
    });

    test("empty case", () => {
        expect(helpers.replaceTwitterUrls("")).toStrictEqual([]);
    });

    test("incomplete url head case", () => {
        const str = "twitter.com/profilename/status/1234512345123451234";
        expect(helpers.replaceTwitterUrls(str)).toStrictEqual([]);
    });

    test("incomplete url tail case", () => {
        const str = "https://twitter.com/profilename/status/123451234";
        expect(helpers.replaceTwitterUrls(str)).toStrictEqual([]);
    });

    test("multiple same links", () => {
        const str = [X_URL, X_URL, X_URL];
        expect(helpers.replaceTwitterUrls(str.join(" "))).toStrictEqual(str);
    });

    test("vxtwitter case should ignore", () => {
        const vx = "https://fxtwitter.com/profilename/status/1234512345123451234";
        expect(helpers.replaceTwitterUrls(vx)).toStrictEqual([]);
    });

    test("fxtwitter case should ignore", () => {
        const fx = "https://fxtwitter.com/profilename/status/1234512345123451234";
        expect(helpers.replaceTwitterUrls(fx)).toStrictEqual([]);
    });
});

describe("Updating Twitter URL tests", () => {
    test("happy path twitter.com", () => {
        expect(helpers.replaceTwitterUrls(TWITTER_URL)).toStrictEqual([VXTWITTER_URL]);
    });

    test("happy path x.com", () => {
        expect(helpers.replaceTwitterUrls(X_URL)).toStrictEqual([VXTWITTER_URL]);
    });
});
