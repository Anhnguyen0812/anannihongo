export type ExerciseLevel = 'N5' | 'N4'
export type ExerciseKind = 'choice' | 'fill' | 'translation' | 'order' | 'reading' | 'listening'

type ExerciseContent = {
    prompt: string
    answer: string
    explanation: string
} & (
    | { kind: 'choice' | 'translation'; choices: string[] }
    | { kind: 'reading'; passage: string; choices: string[] }
    | { kind: 'listening'; audio: string; choices: string[] }
    | { kind: 'fill'; accepted?: string[]; hint: string }
    | { kind: 'order'; words: string[] }
)

export type Exercise = ExerciseContent & { id: string; topic: string }

type ChoiceItem = [prompt: string, choices: string[], explanation: string]
type FillItem = [prompt: string, hint: string, answers: string[], explanation: string]
type OrderItem = [meaning: string, words: string[], explanation: string]
type ComprehensionItem = [text: string, prompt: string, choices: string[], explanation: string]

function choice(kind: 'choice' | 'translation', items: ChoiceItem[]): ExerciseContent[] {
    return items.map(([prompt, choices, explanation]) => ({ kind, prompt, choices, answer: choices[0], explanation }))
}

function fill(items: FillItem[]): ExerciseContent[] {
    return items.map(([prompt, hint, [answer, ...accepted], explanation]) => ({
        kind: 'fill', prompt, hint, answer, accepted, explanation,
    }))
}

function order(items: OrderItem[]): ExerciseContent[] {
    return items.map(([prompt, words, explanation]) => ({ kind: 'order', prompt, words, answer: words.join(''), explanation }))
}

function comprehend(kind: 'reading' | 'listening', items: ComprehensionItem[]): ExerciseContent[] {
    return items.map(([text, prompt, choices, explanation]) => {
        const question = { prompt, choices, answer: choices[0], explanation }
        return kind === 'reading' ? { ...question, kind, passage: text } : { ...question, kind, audio: text }
    })
}

function group(level: ExerciseLevel, topic: string, items: ExerciseContent[]): Exercise[] {
    return items.map(question => ({
        ...question, topic,
        id: [level, question.kind, topic, question.prompt, question.answer].join('|')
    }))
}

export const exerciseBank: Record<ExerciseLevel, Exercise[]> = {
    N5: [
        ...group('N5', 'Trợ từ chỉ nơi diễn ra hành động', choice('choice', [
            ['図書館（　）本を読みます。', ['で', 'に', 'を', 'から'], 'で chỉ nơi hành động đọc diễn ra. に thường chỉ điểm đến hoặc nơi có người, vật.'],
            ['教室（　）日本語を勉強します。', ['で', 'へ', 'を', 'の'], '教室で là “tại lớp học”. へ chỉ hướng di chuyển, còn 勉強します là hoạt động diễn ra ở lớp.'],
            ['公園（　）お弁当を食べます。', ['で', 'が', 'に', 'を'], 'Dùng で để nói hành động ăn diễn ra ở công viên. お弁当 đi với を vì là thứ được ăn.'],
            ['家（　）晩ご飯を作ります。', ['で', 'から', 'が', 'へ'], '家で nghĩa là “ở nhà”. で đánh dấu nơi làm bữa tối.'],
        ])),
        ...group('N5', 'Động từ lịch sự ở quá khứ', fill([
            ['きのう、図書館で本を＿＿。', 'Đổi 読みます sang dạng lịch sự quá khứ khẳng định.', ['読みました', 'よみました'], '読みます đổi đuôi ます thành ました để nói việc đã làm hôm qua.'],
            ['先週、友だちと映画を＿＿。', 'Đổi 見ます sang dạng lịch sự quá khứ khẳng định.', ['見ました', 'みました'], '見ました là dạng quá khứ của 見ます. 先週 nghĩa là tuần trước.'],
            ['けさ、パンを＿＿。', 'Đổi 食べます sang dạng lịch sự quá khứ khẳng định.', ['食べました', 'たべました'], '食べました cho biết hành động ăn đã xảy ra vào sáng nay.'],
            ['きのう、学校へ＿＿。', 'Đổi 行きます sang dạng lịch sự quá khứ khẳng định.', ['行きました', 'いきました'], '行きました là “đã đi”. へ chỉ hướng đến trường.'],
        ])),
        ...group('N5', 'Thời gian và lịch sinh hoạt', choice('translation', [
            ['毎朝、七時に起きます。', ['Mỗi sáng tôi thức dậy lúc bảy giờ.', 'Sáng nay tôi thức dậy lúc bảy giờ.', 'Mỗi tối tôi đi ngủ lúc bảy giờ.', 'Tôi thức dậy trước bảy giờ.'], '毎朝 là mỗi sáng, 七時に là lúc bảy giờ, 起きます là thức dậy.'],
            ['月曜日から金曜日まで働きます。', ['Tôi làm việc từ thứ Hai đến thứ Sáu.', 'Tôi nghỉ từ thứ Hai đến thứ Sáu.', 'Tôi chỉ làm vào thứ Hai và thứ Sáu.', 'Tôi bắt đầu làm việc vào thứ Sáu.'], 'から đánh dấu điểm bắt đầu, まで đánh dấu điểm kết thúc và 働きます là làm việc.'],
            ['毎晩、十時ごろ寝ます。', ['Tối nào tôi cũng đi ngủ khoảng mười giờ.', 'Tối nay tôi thức dậy lúc mười giờ.', 'Tối nào tôi cũng học trước mười giờ.', 'Tôi ngủ đúng mười giờ sáng.'], '毎晩 là mỗi tối. ごろ chỉ thời điểm ước chừng và 寝ます là đi ngủ.'],
        ])),
        ...group('N5', 'Cụm danh từ với の', order([
            ['Đây là sách tiếng Nhật.', ['これ', 'は', '日本語', 'の', '本', 'です'], '日本語の本 là “sách tiếng Nhật”. の nối 日本語 với danh từ 本.'],
            ['Kia là máy ảnh của tôi.', ['あれ', 'は', '私', 'の', 'カメラ', 'です'], '私のカメラ là “máy ảnh của tôi”. の đứng giữa người sở hữu và đồ vật.'],
            ['Đó là ô của cô Yamada.', ['それ', 'は', '山田さん', 'の', '傘', 'です'], '山田さんの傘 là “ô của cô Yamada”. Cụm này đứng sau それは.'],
        ])),
        ...group('N5', 'Tìm thông tin trong thông báo', comprehend('reading', [
            ['図書館のお知らせ\n月曜日から金曜日　午前九時～午後五時\n土曜日　午前十時～午後三時\n日曜日は休みです。', 'Thứ Bảy thư viện mở cửa lúc mấy giờ?', ['10 giờ sáng', '9 giờ sáng', '3 giờ chiều', '5 giờ chiều'], 'Dòng 土曜日 ghi 午前十時～午後三時. Thư viện mở lúc 10 giờ sáng và đóng lúc 3 giờ chiều.'],
            ['パン屋のお知らせ\n営業時間　午前八時～午後六時\n火曜日は休みです。', 'Tiệm bánh nghỉ vào ngày nào?', ['Thứ Ba', 'Thứ Hai', 'Thứ Năm', 'Chủ Nhật'], '火曜日 là thứ Ba. 休みです cho biết cửa hàng nghỉ vào ngày đó.'],
            ['駅前の店\n平日　午前十時～午後八時\n土曜日・日曜日　午前十一時～午後六時', 'Chủ Nhật cửa hàng đóng lúc mấy giờ?', ['6 giờ chiều', '8 giờ tối', '10 giờ sáng', '11 giờ sáng'], 'Chủ Nhật nằm ở dòng 土曜日・日曜日. Mốc cuối của khung giờ là 午後六時, tức 6 giờ chiều.'],
        ])),
        ...group('N5', 'Nghe giờ hẹn cuối cùng', comprehend('listening', [
            ['明日、何時に駅に行きますか。九時はどうですか。九時はちょっと。十時はどうですか。じゃあ、十時に会いましょう。', 'Hai người hẹn gặp lúc mấy giờ?', ['10 giờ', '9 giờ', '8 giờ', '11 giờ'], 'Mốc 九時 bị từ chối bằng ちょっと. Câu cuối chốt 十時に会いましょう, tức gặp lúc 10 giờ.'],
            ['土曜日、何時に会いますか。二時はどうですか。二時は仕事です。じゃあ、三時に会いましょう。はい、三時ですね。', 'Giờ hẹn cuối cùng là mấy giờ?', ['3 giờ', '2 giờ', '4 giờ', '5 giờ'], 'Một người bận làm lúc 2 giờ. Hai người xác nhận 三時, tức 3 giờ.'],
            ['日曜日、十二時に会いますか。十二時は用事があります。一時はどうですか。はい、一時に会いましょう。', 'Hai người đồng ý gặp lúc mấy giờ?', ['1 giờ', '12 giờ', '2 giờ', '11 giờ'], '十二時 là đề xuất đầu tiên. Họ chuyển sang 一時 và đồng ý gặp lúc 1 giờ.'],
        ])),
    ],
    N4: [
        ...group('N4', 'Thử làm gì với ～てみる', choice('choice', [
            ['Dịch “Tôi sẽ thử nấu món này”.\nこの料理を作って（　）。', ['みます', 'います', 'あります', 'おきます'], '～てみる diễn tả làm thử. 作ってみます nghĩa là “sẽ thử làm/nấu”.'],
            ['Dịch “Hãy thử hỏi cô giáo”.\n先生に聞いて（　）ください。', ['みて', 'いて', 'あって', 'おいて'], '聞いてみる là hỏi thử. Đổi みる sang みて để đi với ください.'],
            ['Dịch “Tôi muốn thử dùng từ điển này”.\nこの辞書を使って（　）です。', ['みたい', 'いたい', 'おきたい', 'しまいたい'], '使ってみたい kết hợp ～てみる với ～たい để nói muốn dùng thử.'],
            ['Dịch “Tôi đã thử đọc quyển sách đó”.\nその本を読んで（　）。', ['みました', 'いました', 'ありました', 'おきました'], '読んでみました là dạng lịch sự quá khứ của 読んでみる.'],
        ])),
        ...group('N4', 'Thể た trong mẫu ～たあとで', fill([
            ['宿題を＿＿あとで、テレビを見ます。', 'Đổi する sang thể た.', ['した'], 'Dùng thể た trước あとで. 宿題をしたあとで là “sau khi làm bài tập”.'],
            ['手紙を＿＿あとで、郵便局へ行きます。', 'Đổi 書く sang thể た.', ['書いた', 'かいた'], 'Với 書く, đuôi く đổi thành いた. 手紙を書いたあとで nghĩa là “sau khi viết thư”.'],
            ['薬を＿＿あとで、少し休みます。', 'Đổi 飲む sang thể た.', ['飲んだ', 'のんだ'], 'Với 飲む, đuôi む đổi thành んだ. 薬を飲んだあとで nghĩa là “sau khi uống thuốc”.'],
            ['友だちに＿＿あとで、うちへ帰ります。', 'Đổi 会う sang thể た.', ['会った', 'あった'], 'Với 会う, đuôi う đổi thành った. 会ったあとで nghĩa là “sau khi gặp”.'],
        ])),
        ...group('N4', 'Diễn đạt lý do với ～ので', choice('translation', [
            ['電車が遅れたので、授業に遅れました。', ['Vì tàu đến muộn nên tôi vào lớp muộn.', 'Tàu đến muộn vì tôi vào lớp muộn.', 'Tàu đến đúng giờ nên tôi vào lớp đúng giờ.', 'Dù tàu đến muộn, tôi vẫn vào lớp đúng giờ.'], '遅れたので đưa ra nguyên nhân. Kết quả là 授業に遅れました, tức vào lớp muộn.'],
            ['外は寒いので、コートを着ていきます。', ['Vì ngoài trời lạnh nên tôi sẽ mặc áo khoác ra ngoài.', 'Dù ngoài trời lạnh, tôi vẫn ra ngoài mà không mặc áo khoác.', 'Vì ngoài trời nóng nên tôi sẽ cởi áo khoác.', 'Tôi mặc áo khoác nên ngoài trời lạnh.'], '寒いので là “vì trời lạnh”. 着ていきます là mặc áo rồi đi.'],
            ['きのうは雨だったので、家で勉強しました。', ['Vì hôm qua trời mưa nên tôi học ở nhà.', 'Hôm qua trời mưa vì tôi học ở nhà.', 'Dù hôm qua trời mưa, tôi vẫn đi học ở trường.', 'Vì hôm nay trời mưa nên tôi sẽ học ở nhà.'], '雨だったので là nguyên nhân trong quá khứ. 家で勉強しました là “đã học ở nhà”.'],
        ])),
        ...group('N4', 'Nhờ ai tránh làm gì với ～ないでください', order([
            ['Vui lòng đừng chụp ảnh trong bảo tàng.', ['美術館', 'で', '写真', 'を', '撮らない', 'でください'], '撮らない là dạng phủ định của 撮る. Thêm でください để nhờ ai đó đừng chụp ảnh.'],
            ['Vui lòng đừng mở cửa sổ.', ['窓', 'を', '開けない', 'でください'], '開ける đổi thành 開けない. Mẫu 開けないでください có nghĩa “vui lòng đừng mở”.'],
            ['Vui lòng đừng uống thuốc này.', ['この', '薬', 'を', '飲まない', 'でください'], '飲む đổi thành 飲まない. Đặt を sau 薬 để đánh dấu thứ được uống.'],
        ])),
        ...group('N4', 'Đọc thay đổi và điều kiện', comprehend('reading', [
            ['佐藤さんへ\n明日の会議は、午前十時から午後二時に変わりました。場所は前と同じ三階の会議室です。資料は今日中にメールで送ります。', 'Cuộc họp ngày mai thay đổi thế nào?', ['Đổi sang 2 giờ chiều, phòng họp giữ nguyên.', 'Đổi sang 10 giờ sáng, chuyển sang tầng hai.', 'Giữ giờ cũ, chuyển sang tầng ba.', 'Dời sang ngày khác.'], '午後二時に変わりました cho biết giờ mới là 2 giờ chiều. 前と同じ cho biết địa điểm giữ nguyên.'],
            ['今週の料理教室のお知らせ\n土曜日の教室は、先生の都合で日曜日に行います。時間は午後一時からです。エプロンを持ってきてください。', 'Người tham gia cần làm gì?', ['Đến Chủ Nhật lúc 1 giờ chiều và mang tạp dề.', 'Đến thứ Bảy lúc 1 giờ chiều và mang tạp dề.', 'Đến Chủ Nhật lúc 1 giờ sáng và mang nguyên liệu.', 'Đợi thông báo giờ mới rồi đăng ký lại.'], '日曜日に行います chỉ ngày mới. 午後一時 là 1 giờ chiều và エプロン là tạp dề.'],
            ['プールのお知らせ\n明日は点検のため、午前中は使えません。午後三時から利用できます。午前中に予約した人は、電話で時間を変更してください。', 'Người đã đặt lịch buổi sáng cần làm gì?', ['Gọi điện để đổi giờ đặt.', 'Đến buổi sáng như đã đặt.', 'Gửi email để lấy lại tiền.', 'Đến trước 3 giờ chiều để đăng ký.'], '午前中に予約した人 là người đặt buổi sáng. 電話で時間を変更してください yêu cầu gọi điện đổi giờ.'],
        ])),
        ...group('N4', 'Nghe thay đổi trong kế hoạch', comprehend('listening', [
            ['明日の打ち合わせは十時からでしたね。すみません、午前中は出かけなければならなくなりました。午後二時でもいいですか。はい、場所はいつもの会議室で。分かりました。', 'Kế hoạch cuối cùng của buổi họp là gì?', ['2 giờ chiều, ở phòng họp thường dùng.', '10 giờ sáng, ở phòng họp thường dùng.', '2 giờ chiều, ở một phòng khác.', 'Hủy cuộc họp ngày mai.'], 'Người nói bận buổi sáng và đề nghị 午後二時. いつもの会議室 cho biết vẫn dùng phòng họp quen thuộc.'],
            ['今日の帰りにスーパーに寄って、牛乳を買ってきてくれる。牛乳は朝買ったよ。じゃあ、卵をお願い。パンはまだあるから、買わなくていいよ。分かった。', 'Người được nhờ cần mua gì?', ['Trứng', 'Sữa', 'Bánh mì', 'Sữa và bánh mì'], 'Sữa đã mua sáng nay. Sau đó người nói đổi yêu cầu thành 卵をお願い và nói bánh mì vẫn còn.'],
            ['明日は雨が降るそうですね。公園で昼ご飯を食べる予定でしたが、駅の近くの店にしませんか。いいですね。待ち合わせの場所は駅の入口のままで。はい、十二時に。', 'Hai người sẽ gặp nhau ở đâu và lúc nào?', ['Lối vào nhà ga lúc 12 giờ.', 'Trong công viên lúc 12 giờ.', 'Trong quán gần ga lúc 12 giờ.', 'Lối vào nhà ga lúc 2 giờ.'], 'Nơi ăn đổi sang quán gần ga. 駅の入口のままで cho biết điểm gặp vẫn là lối vào nhà ga, lúc 十二時.'],
        ])),
    ],
}

export function normalizeExerciseAnswer(answer: string) {
    return answer.normalize('NFKC').replace(/\s/g, '').replace(/[。.!！?？]+$/u, '')
}

export function shuffled<T>(items: readonly T[]) {
    const result = [...items]
    for (let index = result.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1))
        const item = result[index]
        result[index] = result[other]
        result[other] = item
    }
    return result
}
