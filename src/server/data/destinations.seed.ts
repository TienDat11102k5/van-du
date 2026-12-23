import {
  DIFFICULTY_LABELS,
  REGION_LABELS,
  type Destination,
} from '@/types/domain';

export const DESTINATIONS_SEED: readonly Destination[] = [
  {
    slug: 'ha-giang',
    name: 'Hà Giang',
    province: 'Hà Giang',
    region: 'tay-bac',
    regionLabel: REGION_LABELS['tay-bac'],
    difficulty: 'kham-pha',
    difficultyLabel: DIFFICULTY_LABELS['kham-pha'],
    image: '/images/hero-hagiang.jpg',
    imageAspect: 'landscape',
    coordinates: '23.2754° N, 105.3635° E',
    elevation: '1.450 m',
    bestSeason: 'Tháng 9 – Tháng 11',
    durationDays: 4,
    priceFromVnd: 8_900_000,
    tagline: 'Biển mây vắt ngang cao nguyên đá tai mèo và những khúc cua lặng gió.',
    summary:
      'Bốn ngày đi chậm qua Quản Bạ, Yên Minh, Đồng Văn và hẻm vực Tu Sản — nơi đá xám giữ nhiệt ngày và sương mỏng ôm lấy nếp nhà trình tường mỗi sáng sớm.',
    editorialNote:
      'Ở Hà Giang, vẻ đẹp không nằm ở việc chạy trọn cung đường trong thời gian ngắn nhất, mà ở khoảnh khắc dừng xe giữa lưng đèo lúc bình minh vừa hé, nghe tiếng gió lướt qua vạt tam giác mạch còn đẫm sương.',
    highlights: [
      'Đón bình minh trên sống núi Mã Pí Lèng khi mây còn phủ kín lòng hẻm Tu Sản.',
      'Ở lại một đêm tại nhà trình tường của người Lô Lô Chải dưới chân cột cờ Lũng Cú.',
      'Chèo thuyền nhỏ đi chậm dọc dòng Nho Quế màu xanh ngọc khi vắng đoàn khách.',
      'Thưởng thức trà shan tuyết cổ thụ rang tay cùng phiên chợ vùng cao sáng sớm.',
    ],
    itinerary: [
      {
        day: 1,
        title: 'Qua cổng trời lên miền đá xám',
        summary:
          'Rời trung tâm thành phố khi nắng chưa gắt, vượt dốc Bắc Sum đến Quản Bạ và dừng lại ở thung lũng thông Yên Minh để nghỉ đêm giữa khí trời se lạnh.',
        highlight: 'Hoàng hôn nhuộm bạc những triền núi đôi Cô Tiên và rừng thông Yên Minh.',
      },
      {
        day: 2,
        title: 'Dinh thự đá và bản làng dưới chân núi',
        summary:
          'Đi dọc cao nguyên đá Đồng Văn, ghé không gian kiến trúc Vương Chí Sình rồi tìm về Lô Lô Chải khi khói bếp bắt đầu vương trên mái ngói âm dương.',
        highlight: 'Bữa tối bên bếp củi ấm và câu chuyện bản địa tại nhà trình tường cổ.',
      },
      {
        day: 3,
        title: 'Mã Pí Lèng và mặt nước Nho Quế',
        summary:
          'Khởi hành từ sớm tinh mơ trước khi sương tan, thả bước men theo vách đá Mã Pí Lèng rồi xuống bến thuyền tận hưởng sự tĩnh lặng của hẻm vực Tu Sản.',
        highlight: 'Khoảng lặng giữa vách đá dựng đứng và làn nước xanh sâu của sông Nho Quế.',
      },
    ],
  },
  {
    slug: 'trang-an-ninh-binh',
    name: 'Tràng An – Ninh Bình',
    province: 'Ninh Bình',
    region: 'tay-bac',
    regionLabel: REGION_LABELS['tay-bac'],
    difficulty: 'vua-suc',
    difficultyLabel: DIFFICULTY_LABELS['vua-suc'],
    image: '/images/dest-ninhbinh.jpg',
    imageAspect: 'portrait',
    coordinates: '20.2506° N, 105.9372° E',
    elevation: '45 m',
    bestSeason: 'Tháng 2 – Tháng 5',
    durationDays: 3,
    priceFromVnd: 5_400_000,
    tagline: 'Mặt nước xanh trầm luồn qua những ngọn núi đá vôi chìm trong sương sớm.',
    summary:
      'Một nhịp đi vừa vặn giữa đò nan lặng tiếng, đường mòn ven đầm và những ngôi đền rêu phong nằm sâu trong thung lũng ngập nước của đất cố đô.',
    editorialNote:
      'Nếu ghé Tràng An đúng giờ xanh trước khi mặt trời lên cao, cả vùng núi đá vôi như thu mình vào một bức thủy mặc. Chỉ còn tiếng mái chèo khua nhẹ và mùi cỏ ướt bay dọc bờ lau.',
    highlights: [
      'Xuống đò chuyến đầu tiên trong ngày khi mặt nước Tràng An còn phẳng như gương.',
      'Đạp xe chậm qua những con đường làng ven đồng lúa và chân núi Hoa Lư.',
      'Dạo bước trên triền đá Vân Long lúc chim rừng bay về tổ trong ráng chiều.',
      'Nghỉ đêm tại khu nhà vườn sát đầm sen với không gian hoàn toàn tách khỏi phố thị.',
    ],
    itinerary: [
      {
        day: 1,
        title: 'Chiều muộn bên triền đầm Vân Long',
        summary:
          'Rời Hà Nội theo lối nhỏ tránh tuyến cao tốc đông đúc, nhận phòng sát chân núi đá vôi và thả bộ ra đầm ngập nước khi ánh chiều dịu xuống.',
        highlight: 'Khung cảnh tĩnh mịch của đầm Vân Long in bóng những vách đá xám.',
      },
      {
        day: 2,
        title: 'Giờ xanh trên dòng nước Tràng An',
        summary:
          'Bắt đầu chuyến đò riêng lúc sáng sớm đi qua những hang nước thấp và thung lũng kín, buổi chiều dành thời gian thong dong đạp xe quanh làng cổ Hoa Lư.',
        highlight: 'Ánh sáng sớm rọi qua cửa hang soi rõ thảm rong rêu dưới đáy nước trong.',
      },
      {
        day: 3,
        title: 'Đường núi Bích Động và vị trà cố đô',
        summary:
          'Dành buổi sáng tản bộ qua bậc đá rêu phong của Bích Động, ngồi uống trà dưới hiên nhà cổ trước khi thong thả quay về thành phố.',
        highlight: 'Sự yên ả của tam quan đá và hương sen thoảng trên gió đầu hạ.',
      },
    ],
  },
  {
    slug: 'da-lat',
    name: 'Đà Lạt',
    province: 'Lâm Đồng',
    region: 'cao-nguyen',
    regionLabel: REGION_LABELS['cao-nguyen'],
    difficulty: 'thu-thai',
    difficultyLabel: DIFFICULTY_LABELS['thu-thai'],
    image: '/images/dest-dalat.jpg',
    imageAspect: 'portrait',
    coordinates: '11.9404° N, 108.4583° E',
    elevation: '1.500 m',
    bestSeason: 'Tháng 11 – Tháng 3',
    durationDays: 3,
    priceFromVnd: 5_900_000,
    tagline: 'Những tầng đồi thông giăng sương nơi thời gian trôi chậm theo mùi nhựa rừng.',
    summary:
      'Hành trình lùi hẳn ra rìa phố, dành trọn ba ngày cho những con dốc yên tĩnh, vườn cà phê Arabica vùng Cầu Đất và những buổi sáng nghe sương nhỏ trên mái gỗ.',
    editorialNote:
      'Đà Lạt đẹp nhất khi ta không cố ghi nhớ thêm một quán cà phê mới nào. Chỉ cần một chiếc ghế gỗ hướng về thung lũng thông, sương mù tự biết cách kể hết câu chuyện của cao nguyên.',
    highlights: [
      'Đi bộ thư thái dưới tán rừng thông già bên hồ Tuyền Lâm lúc sáng sớm.',
      'Gặp gỡ người trồng cà phê tại Cầu Đất và thử nếm từng mẻ rang thủ công.',
      'Đọc sách và nghe đĩa than trong biệt thự gỗ nhỏ nằm khuất sau đồi thông.',
      'Ngắm lớp mây mỏng trôi ngang sườn núi từ triền đồi không đông khách.',
    ],
    itinerary: [
      {
        day: 1,
        title: 'Tìm về khoảng rừng ngoài rìa phố',
        summary:
          'Nhận phòng tại một căn nhà gỗ ven hồ, để lại lịch trình gấp gáp và dạo quanh con đường đất đỏ xuyên qua những vạt thông đang lên hương.',
        highlight: 'Ánh nắng xiên qua thân thông tạo thành từng dải sáng mỏng trên nền lá.',
      },
      {
        day: 2,
        title: 'Sương sớm Cầu Đất và hương cà phê mới rang',
        summary:
          'Đón bình minh trên đồi trà cũ rồi ghé thăm nông trại Arabica độ cao 1.650 m, chiều quay về thả lỏng với bữa tối rau củ mùa lạnh bên lò sưởi.',
        highlight: 'Tách cà phê nóng pha tay giữa biển sương mỏng giăng ngang triền dốc.',
      },
      {
        day: 3,
        title: 'Nhịp sáng chậm trước giờ rời cao nguyên',
        summary:
          'Ngồi yên bên mặt hồ lặng sóng, ghi lại vài dòng nhật ký hành trình và ghé vườn hoa mộc mạc ven đường trước khi ra sân bay.',
        highlight: 'Mặt hồ Tuyền Lâm phẳng lặng phản chiếu dải mây cuối cùng buổi sáng.',
      },
    ],
  },
  {
    slug: 'con-dao',
    name: 'Côn Đảo',
    province: 'Bà Rịa – Vũng Tàu',
    region: 'bien-dao',
    regionLabel: REGION_LABELS['bien-dao'],
    difficulty: 'thu-thai',
    difficultyLabel: DIFFICULTY_LABELS['thu-thai'],
    image: '/images/dest-condao.jpg',
    imageAspect: 'landscape',
    coordinates: '8.6869° N, 106.6061° E',
    elevation: '12 m',
    bestSeason: 'Tháng 3 – Tháng 8',
    durationDays: 3,
    priceFromVnd: 9_800_000,
    tagline: 'Vịnh nước ngọc bích nằm nép dưới những vách đá hoa cương đón gió biển lặng.',
    summary:
      'Một kỳ nghỉ chậm bên bờ biển nguyên sơ nhất phía Nam, cân bằng giữa nắng dịu cuối chiều, những rặng bàng cổ thụ và nhịp sinh thái rừng ngập mặn vùng vịnh.',
    editorialNote:
      'Điều giữ chân người ta lâu nhất ở Côn Đảo không hẳn là màu nước xanh trong, mà là cảm giác yên ả lạ thường khi cả con đường ven biển chỉ có tiếng sóng vỗ đều và bóng núi trải dài lúc hoàng hôn.',
    highlights: [
      'Ngắm hoàng hôn trên vịnh Đầm Trầu và mũi Cá Mập từ dải đá hoa cương tự nhiên.',
      'Đi bộ xuyên rừng quốc gia Côn Đảo để đến bãi Ông Đụng hoàn toàn tĩnh lặng.',
      'Trải nghiệm lặn ngắm san hô cùng hướng dẫn viên bảo tồn tại vùng biển lặng.',
      'Dạo bước dưới hàng bàng cổ thụ dọc đường Tôn Đức Thắng lúc chiều muộn.',
    ],
    itinerary: [
      {
        day: 1,
        title: 'Chiều gió biển và con đường ven mũi đá',
        summary:
          'Hạ cánh giữa màu xanh của núi và biển, nhận phòng hướng vịnh và chạy xe chậm qua cung đường ven biển đón ráng chiều đổ trên vách đá hoa cương.',
        highlight: 'Sắc vàng dịu trải dài trên mặt vịnh phẳng lặng trước khi tắt nắng.',
      },
      {
        day: 2,
        title: 'Từ tán rừng nguyên sinh ra tới rặng san hô',
        summary:
          'Buổi sáng đi bộ nhẹ dưới bóng cây rừng Côn Đảo để chạm tới bãi đá Ông Đụng, buổi chiều xuống thuyền ra vùng nước trong ngắm hệ sinh thái biển.',
        highlight: 'Làn nước ngọc bích trong vắt nơi ranh giới giữa rừng già và đại dương.',
      },
      {
        day: 3,
        title: 'Lắng nghe quá khứ và rời đảo trong yên ả',
        summary:
          'Dành sáng cuối đi bộ chậm qua những dãy tường vàng rêu phong, ngồi dưới tán bàng uống trà đá rồi thong thả ra sân bay Cỏ Ống.',
        highlight: 'Không khí tĩnh lặng và bóng nắng vỡ trên con đường ven biển buổi sớm.',
      },
    ],
  },
  {
    slug: 'phong-nha-son-doong',
    name: 'Phong Nha – Sơn Đoòng',
    province: 'Quảng Bình',
    region: 'mien-trung',
    regionLabel: REGION_LABELS['mien-trung'],
    difficulty: 'kham-pha',
    difficultyLabel: DIFFICULTY_LABELS['kham-pha'],
    image: '/images/dest-sondoong.jpg',
    imageAspect: 'portrait',
    coordinates: '17.5906° N, 106.2833° E',
    elevation: '320 m',
    bestSeason: 'Tháng 2 – Tháng 7',
    durationDays: 5,
    priceFromVnd: 18_500_000,
    tagline: 'Những dải nắng nguyên sơ xuyên qua hố sụt xuống thảm rêu cổ đại trong lòng núi.',
    summary:
      'Hành trình khám phá hệ thống hang động kỳ vĩ của di sản Phong Nha – Kẻ Bàng theo tiêu chuẩn an toàn nhỏ nhóm, nơi từng bước chân đều nhắc ta về sự nhỏ bé trước thiên nhiên.',
    editorialNote:
      'Đứng giữa vòm đá rộng đến mức sương mù tự cuộn thành mây, bạn sẽ hiểu vì sao ánh sáng lại mang trọng lượng. Một chùm nắng rơi thẳng xuống khu rừng ngầm đủ khiến cả nhóm lặng im hàng phút.',
    highlights: [
      'Đi bộ xuyên rừng nguyên sinh Kẻ Bàng cùng đội ngũ chuyên gia hang động bản địa.',
      'Chạm vào khoảnh khắc tia nắng xuyên qua hố sụt rọi lên thảm dương xỉ cổ đại.',
      'Cắm trại qua đêm cạnh dòng suối ngầm trong không gian tuyệt đối yên tĩnh.',
      'Hoàn thiện hành trình với buổi tối phục hồi bên sông Son thanh bình.',
    ],
    itinerary: [
      {
        day: 1,
        title: 'Gặp gỡ tại Phong Nha và chuẩn bị hành trang',
        summary:
          'Di chuyển về bờ sông Son, kiểm tra thiết bị an toàn, nghe giới thiệu chi tiết về địa chất karst và nghỉ sớm giữa tiếng gió thổi qua triền núi.',
        highlight: 'Sông Son xanh thẫm uốn mình dưới những rặng đá vôi mờ sương chiều.',
      },
      {
        day: 2,
        title: 'Xuyên rừng già vào cửa hang lớn',
        summary:
          'Bắt đầu chặng trekking qua lối mòn dưới tán cây cổ thụ và những khúc suối cạn mát lạnh để chạm ngưỡng cửa hang ngập đầy hơi sương mát.',
        highlight: 'Khoảnh khắc gió lạnh từ lòng hang thổi ra đối lập hẳn với rừng nhiệt đới.',
      },
      {
        day: 3,
        title: 'Chùm nắng giữa thảm rêu nguyên thủy',
        summary:
          'Tiến sâu theo lộ trình khảo sát để ngắm ánh sáng tự nhiên rọi thẳng xuống hố sụt và dựng trại giữa vòm đá bao la của vùng rừng ngầm.',
        highlight: 'Ánh sáng ban trưa rạch qua màn sương hang động như một sân khấu tự nhiên.',
      },
    ],
  },
];
