export class Constants {
    /**
     * According to research *(1,2), the coefficients of energy per kilogram of bodily mass can be divided into two
     * groups: fat mass and fat-free mass. Fat mass consists of about 9500 kcal/kg. Fat-free mass consists of about
     * 1020 kcal/kg.
     *
     * *(1) May 2010 - https://pmc.ncbi.nlm.nih.gov/articles/PMC2879256
     * *(2) June 2017 - https://journals.plos.org/plosone/article/file?id=10.1371%2Fjournal.pone.0189590&type=printable#page=4
     */
    public static readonly KCAL_PER_KG_FAT_MASS = 9500;
    public static readonly KCAL_PER_KG_LEAN_MASS = 1020;
}
