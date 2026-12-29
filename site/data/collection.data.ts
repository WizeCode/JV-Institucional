import type { PhotoGalleryData } from "@/site/components/sections/photo-gallery.astro"
import type { ImageMetadata } from "astro"

import photo01 from "@/site/assets/collection/01.jpg"
import photo02 from "@/site/assets/collection/02.jpg"
import photo03 from "@/site/assets/collection/03.jpg"
import photo04 from "@/site/assets/collection/04.jpg"
import photo05 from "@/site/assets/collection/05.jpg"
import photo06 from "@/site/assets/collection/06.jpg"
import photo07 from "@/site/assets/collection/07.jpg"
import photo08 from "@/site/assets/collection/08.jpg"
import photo09 from "@/site/assets/collection/09.jpg"
import photo10 from "@/site/assets/collection/10.jpg"
import photo11 from "@/site/assets/collection/11.jpg"
import photo12 from "@/site/assets/collection/12.jpg"
import photo13 from "@/site/assets/collection/13.jpg"
import photo14 from "@/site/assets/collection/14.jpg"
import photo15 from "@/site/assets/collection/15.jpg"
import photo16 from "@/site/assets/collection/16.jpg"
import photo17 from "@/site/assets/collection/17.jpg"
import photo18 from "@/site/assets/collection/18.jpg"
import photo19 from "@/site/assets/collection/19.jpg"
import photo20 from "@/site/assets/collection/20.jpg"
import photo21 from "@/site/assets/collection/21.jpg"
import photo22 from "@/site/assets/collection/22.jpg"
import photo23 from "@/site/assets/collection/23.jpg"
import photo24 from "@/site/assets/collection/24.jpg"
import photo25 from "@/site/assets/collection/25.jpg"
import photo26 from "@/site/assets/collection/26.jpg"
import photo27 from "@/site/assets/collection/27.jpg"

export const metadata = {
    title: "Coleção de semijoias: colares, brincos e pulseiras - JadeVine",
    description:
        "Veja fotos das semijoias da JadeVine: colares, gargantilhas, brincos, pulseiras e anéis, em tons dourados e prateados, para revender em consignação.",
}

export const pageTop = { title: "Nossa coleção que inspira" }

/** To swap or add a photo: put the file in `site/assets/collection/` and list it here. */
const photos: [ImageMetadata, string][] = [
    [
        photo01,
        "Cinco pulseiras douradas com corações e pedras coloridas no pulso",
    ],
    [photo02, "Colares dourados com crucifixos em um expositor rosa"],
    [photo03, "Gaveta com brincos de pedras coloridas"],
    [photo04, "Colares prateados, um deles com corações de cristal"],
    [photo05, "Colares prateados com pingentes de estrela e de coração"],
    [photo06, "Gargantilha e anéis com pedras verdes"],
    [photo07, "Gargantilha, colar e anel com pedras verdes"],
    [photo08, "Colares dourados com pingentes de coração"],
    [photo09, "Dois colares dourados com pingentes de coração em um expositor"],
    [photo10, "Colar dourado com crucifixo cravejado"],
    [photo11, "Pulseiras douradas com corações e pedras coloridas"],
    [photo12, "Brinco longo com pedras azuis"],
    [photo13, "Colar com pedra escura e colar com pingente de coração"],
    [photo14, "Colares dourados com pingentes de coração e patinha"],
    [photo15, "Três colares dourados com pingentes de patinha, osso e gato"],
    [photo16, "Colares dourados com mão de Fátima e pingente colorido"],
    [photo17, "Gargantilha colorida, colar de coração e brinco de pérola"],
    [photo18, "Colar dourado com pingente de patinha e colar com coração"],
    [photo19, "Colares dourados com pingentes de coração vazado"],
    [photo20, "Colares prateados em um expositor no showroom"],
    [photo21, "Parede do showroom com colares expostos"],
    [photo22, "Colar dourado de argolas"],
    [photo23, "Brincos com pedras e colar com pingente de pássaro"],
    [photo24, "Gargantilha com pedras coloridas"],
    [photo25, "Três pulseiras prateadas com pedras coloridas"],
    [photo26, "Gargantilha cravejada e colar de corações de cristal"],
    [photo27, "Colar dourado com medalha redonda"],
]

export const gallery: PhotoGalleryData = {
    title: "Novidades 2026",
    description: "Seleções incríveis para você!",
    openLabel: "Ampliar foto",
    closeLabel: "Fechar foto",
    photos: photos.map(([image, alt]) => ({ image, alt })),
}
