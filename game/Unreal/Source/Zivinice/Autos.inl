// Compact European sport saloon. Origin at the road, +X toward the bonnet.
// The 2.66 m wheelbase and 1.616 m track match FZDrive.
{
    constexpr uint32 Rubber = 0x171A1D, Trim = 0x20262B, Glass = 0x263D49;
    constexpr uint32 Alloy = 0xBBC4CA, Lamp = 0xE6F5FF, Stop = 0xEC2820;

    // Narrow undertray and inset body behind the tires leave open wheel wells.
    Part(Root,-.01,0,.159,4.31,1.37,.509,0,Rubber);
    Part(Root,-.15,0,.213,1.89,1.816,.49,0,Paint);
    Part(Root,1.883,0,.226,.628,1.792,.48,0,Paint);
    Part(Root,-2.006,0,.221,.304,1.789,.50,0,Paint);
    Part(Root,.013,0,.674,4.298,1.821,.17,0,Paint);
    Part(Root,1.574,0,.835,1.076,1.723,.066,0,Paint,-.075);
    Part(Root,-.405,0,.826,2.902,1.745,.128,0,Paint);
    Part(Root,-1.897,0,.825,.483,1.766,.146,0,Paint);
    Part(Root,.008,0,.914,2.001,1.579,.064,0,Trim);

    // Pitched front and back glass, rearward cabin, trim and panoramic roof.
    Part(Root,-.294,0,.958,1.335,1.577,.427,0,Glass);
    Part(Root,.635,0,.836,.86,1.536,.374,0,Glass,-.568);
    Part(Root,-1.216,0,.842,.839,1.54,.374,0,Glass,.596);
    Part(Root,-.295,0,1.383,1.356,1.539,.066,0,Paint);
    Part(Root,-.243,0,1.45,1.077,1.263,.013,0,Trim);

    for (double side : {-1.0,1.0})
    {
        for (double axle : {-1.48,1.18})
        {
            Wheel(Root,axle,side*.808,.335,.335,.229,Rubber);
            Wheel(Root,axle,side*.925,.335,.226,.016,Alloy);
            Wheel(Root,axle,side*.937,.335,.174,.012,Trim);
            Wheel(Root,axle,side*.948,.335,.082,.014,Alloy);
        }

        // Windscreen surround, centre post and broad painted C-pillar.
        Part(Root,.747,side*.786,1.125,.874,.052,.071,0,Paint,-.569);
        Part(Root,-.193,side*.794,.961,.104,.032,.425,0,Trim);
        Part(Root,-1.317,side*.782,1.112,.825,.079,.12,0,Paint,.596);
        Part(Root,-.301,side*.822,.928,2.675,.041,.026,0,Alloy);
        Part(Root,.695,side*.938,.999,.185,.265,.097,side*.16,Paint);
        Part(Root,-.15,side*.913,.205,1.923,.039,.063,0,Trim);
        Part(Root,-.075,side*.916,.797,.178,.02,.024,0,Alloy);
        Part(Root,-.896,side*.916,.797,.178,.02,.024,0,Alloy);

        // Front light signatures and separate rear lenses.
        Part(Root,2.169,side*.639,.677,.061,.47,.105,side*-.095,Trim);
        Part(Root,2.202,side*.639,.742,.026,.442,.027,side*-.095,Lamp);
        Part(Root,-2.148,side*.598,.714,.054,.504,.112,side*.062,0x701922);
        Part(Root,-2.182,side*.598,.771,.022,.481,.032,side*.062,Stop);
        Part(Root,-2.173,side*.612,.228,.104,.167,.074,0,Alloy);
    }

    // Radiator grille, splitter, rear valance, plate surround and boot lip.
    Part(Root,2.188,0,.417,.058,.829,.338,0,Trim);
    Part(Root,2.218,0,.683,.016,.814,.024,0,Alloy);
    Part(Root,2.117,0,.171,.189,1.839,.076,0,Rubber);
    Part(Root,-2.113,0,.169,.175,1.803,.129,0,Trim);
    Part(Root,-2.165,0,.493,.025,.564,.156,0,Trim);
    Part(Root,-2.182,0,.509,.014,.517,.123,0,0xE5E4DB);
    Part(Root,-2.193,.229,.51,.011,.053,.121,0,0x1C508E);
    Part(Root,-2.062,0,.968,.184,1.743,.04,0,Paint);
}
